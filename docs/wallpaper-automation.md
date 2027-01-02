# Wallpaper as code

Keep the coastlines from [Skerries](https://ylanallouche.github.io/color-whirl/?look=Skerries) and borrow the colors of [Candyfloss](https://ylanallouche.github.io/color-whirl/?look=Candyfloss). Then change the seed and dimensions for a second screen. The input is one JSON recipe, so you can review a palette change without comparing two images pixel by pixel.

![Four renders of Skerries. The first three share a ring of islands in green, coral and lilac. The last splits off an island at lower right.](wallpaper-automation.webp)

The top row shows the original palette and pywal. The bottom row shows Matugen and the Ansible variation, scaled to match. Follow the small islands on the right to see what changes when the seed moves from 130 to 131.

## Start in a scratch directory

From the repository root, run `pnpm install --frozen-lockfile` and `pnpm build:cli` with Node 20 and pnpm 8. The examples use Bash on Linux, jq, ImageMagick with WebP support, Chromium, pywal 3.3.0, Matugen 2.4.1 and ansible-core 2.20.5. Adjust the Chromium path for your installation.

Run the blocks in order. The first opens a clean shell with a temporary home. The remaining commands write there, leaving your desktop and existing theme files alone.

```bash
scratch=$(mktemp -d) &&
env -i PATH="$PATH" HOME="$scratch" repo="$PWD" \
  PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium bash --noprofile --norc
```

```bash
cd "${HOME:?}" && test -f "${repo:?Start the clean shell first}/packages/cli/dist/index.js" || exit
echo "$PWD"
cli="$repo/packages/cli/dist/index.js"
gallery="$repo/packages/web/src/lib/gallery"
source_image="$gallery/thumbnails/Candyfloss.webp"
cp "$gallery/recipes/Skerries.json" base.json
jq '.colors' base.json > original.json
```

## Fix the shape before changing colors

The function takes a palette file, seed, width, height and output name. Skerries uses five swatches and a separate contour color. Keep the line color and all terrain settings fixed to compare the fills. Pass numbers through `--argjson` so they stay numeric.

```bash
render() {
  jq --slurpfile palette "$1" --argjson seed "$2" \
    --argjson w "$3" --argjson h "$4" \
    '. + {renderVersion: 1, colors: $palette[0], seed: $seed,
          width: $w, height: $h}' base.json > "$5.json" &&
    node "$cli" --config "@$5.json" --output "$5.png"
}
render original.json 130 640 360 islands
```

## Extract swatches with pywal

Use the thumbnail as a small, fixed input. With ImageMagick 7, pywal may print a warning about its use of the older `convert` command. The flags skip wallpaper changes, terminal and TTY updates, and desktop reloads. Read the generated JSON directly. The order below puts the light foreground first and the dark background last.

```bash
wal -q -n -s -t -e -i "$source_image"
jq '.colors | [.color15, .color4, .color2, .color5, .color0]' \
  .cache/wal/colors.json > wal.json
render wal.json 130 640 360 coral
```

## Map Matugen roles to terrain

Matugen builds a theme from the image. Use a template to select five dark-mode roles. This configuration writes one palette file and defines no wallpaper command or hooks.

```bash
cat > matugen.toml <<'EOF'
[config]
[templates.palette]
input_path = "./palette.json"
output_path = "./matugen.json"
EOF
cat > palette.json <<'EOF'
[
  "{{colors.on_surface.default.hex}}",
  "{{colors.primary.default.hex}}",
  "{{colors.tertiary.default.hex}}",
  "{{colors.primary_container.default.hex}}",
  "{{colors.surface.default.hex}}"
]
EOF
matugen image "$source_image" -m dark -c matugen.toml
render matugen.json 130 640 360 lilac
```

## Render another screen with Ansible

Reuse the Matugen recipe. Override the seed and dimensions in a local playbook. The `combine` filter preserves the other top-level fields. The command runs on each invocation, so changes to the renderer also reach the PNG.

```bash
cat > screen.yml <<'EOF'
- hosts: localhost
  connection: local
  gather_facts: false
  vars:
    recipe: "{{ lookup('file', playbook_dir + '/lilac.json') | from_json }}"
    screen: {seed: 131, width: 800, height: 450}
  tasks:
    - name: Save the screen recipe
      ansible.builtin.copy:
        content: "{{ recipe | combine(screen) | to_nice_json }}"
        dest: "{{ playbook_dir }}/screen.json"
        mode: '0600'
    - name: Render the wallpaper
      ansible.builtin.command:
        chdir: "{{ playbook_dir }}"
        argv:
          - node
          - "{{ lookup('env', 'repo') }}/packages/cli/dist/index.js"
          - --config
          - "@screen.json"
          - --output
          - screen.png
EOF
ansible-playbook -i localhost, screen.yml
magick identify -format '%f %wx%h\n' islands.png coral.png lilac.png screen.png
```

Expect three 640 × 360 images and one 800 × 450 image. Compare each of these with `lilac.png` to separate the two changes.

```bash
render matugen.json 131 640 360 next
render matugen.json 130 800 450 large
```

The first changes only the seed. The second keeps the coastline at a larger size with the same aspect ratio. Type `exit` to return to your original shell. Your files remain in `$scratch`.

## Pin the inputs

Record `git rev-parse HEAD` in the checkout and rebuild that commit with its frozen lockfile. Save the original image, generated palettes, final recipes and tool versions alongside it. The [live gallery](https://ylanallouche.github.io/color-whirl/) can change. For a repeatable run, use your saved inputs. Chromium, graphics drivers and color extraction versions can affect pixels.

These examples use a plain v1 recipe. A missing `renderVersion` also means v1. For a saved editor state, edit the recipe inside `c` and preserve the outer mode and format. See [recipe compatibility](render-version.md) before changing versions. A seed alone cannot restore a palette or canvas size.
