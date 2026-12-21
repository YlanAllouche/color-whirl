interface Task<Frame> {
  key: string;
  worker: Worker;
  listeners: Set<(frame: Frame | Error) => void>;
  latest?: Frame;
}

// One cache per editor. Preview and export can follow the same computation,
// but editing during an export must not cancel or mutate its snapshot.
export class LightingCache<Frame extends { samples: number }> {
  private current?: Task<Frame>;

  private start(key: string, samples: number, worker: Worker): Task<Frame> {
    const task: Task<Frame> = { key, worker, listeners: new Set() };
    worker.onmessage = ({ data }: MessageEvent<Frame>) => {
      task.latest = data;
      if (data.samples === samples) worker.terminate();
      for (const listener of task.listeners) listener(data);
    };
    worker.onerror = event => {
      worker.terminate();
      if (this.current === task) this.current = undefined;
      for (const listener of task.listeners) listener(new Error(event.message || 'Lighting worker failed'));
    };
    return task;
  }

  protected run(key: string, samples: number, signal: AbortSignal, update: (frame: Frame) => void, start: () => Worker) {
    signal.throwIfAborted();
    if (this.current?.key !== key) this.current = this.start(key, samples, start());
    const task = this.current;
    return new Promise<Frame>((resolve, reject) => {
      const stop = () => {
        signal.removeEventListener('abort', abort);
        task.listeners.delete(listener);
        if (!task.listeners.size && task.latest?.samples !== samples) {
          task.worker.terminate();
          if (this.current === task) this.current = undefined;
        }
      };
      const abort = () => {
        stop();
        reject(signal.reason);
      };
      const listener = (frame: Frame | Error) => {
        try {
          if (frame instanceof Error) throw frame;
          update(frame);
          if (frame.samples === samples) {
            stop();
            resolve(frame);
          }
        } catch (error) {
          stop();
          reject(error);
        }
      };
      signal.addEventListener('abort', abort);
      task.listeners.add(listener);
      if (task.latest) listener(task.latest);
    });
  }
}
