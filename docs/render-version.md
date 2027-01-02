# Recipe rendering compatibility

Open [Cobalt](https://ylanallouche.github.io/color-whirl/?look=Cobalt) and choose **Save JSON**. The recipe includes `"renderVersion": 1`. Remove that field and reopen the file through **Gallery → Open JSON**. The folds should keep their framing and highlights. Saving again makes v1 explicit.

An omitted field always means v1. The editor, embedded component and CLI accept numeric 1 and reject other values, including null and strings. For shared links and saved lighting states the field belongs inside `c`. The outer `v: 1` describes editor state encoding. The JSON schema revision describes the recipe structure. Neither selects a renderer.

Use `resolveRenderVersion(recipe.renderVersion)` before applying defaults or choosing a renderer. It returns the supported major or throws `UnsupportedRenderVersionError`. Hosts can validate external data this way before passing it to the embedded editor. New recipes use `CURRENT_RENDER_VERSION`.

## When to bump

Bump the render major when an intentional change would materially alter an existing recipe with the same settings. Keep the previous rendering path available for old recipes. New generators, opt-in settings with neutral defaults and schema-only changes can keep the same major. Browser, GPU and codec variation can still affect individual pixels.

## Future comparison

When another renderer exists, add a separate opt-in comparison. Use the resolver to select the original renderer and pass a copy to the candidate renderer. Test both with the same seed, camera, dimensions, palette, lights and sampling settings. Compare settled previews and full-size exports side by side. Cancel must preserve the original recipe and link. Only explicit acceptance should save the new major. There is currently one renderer version.
