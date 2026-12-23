import { it, expect } from 'vitest';
import '../config';

class MockWorker {
    url: string | URL;

    constructor(url: string | URL) {
        this.url = url;
    }
}

globalThis.Worker = MockWorker as unknown as typeof Worker;

it('returns a json worker when requested with a worker id and json label', () => {
    const worker = self.MonacoEnvironment?.getWorker?.(
        '1',
        'json'
    ) as unknown as MockWorker;
    expect(worker).toBeDefined();
    expect(String(worker.url)).toContain('json.worker');
});

it('returns an html worker when requested for the html language label', () => {
    const worker = self.MonacoEnvironment?.getWorker?.(
        '1',
        'html'
    ) as unknown as MockWorker;
    expect(worker).toBeDefined();
    expect(String(worker.url)).toContain('html.worker');
});
