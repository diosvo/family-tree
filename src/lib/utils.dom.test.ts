// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { downloadFile } from './utils';

afterEach(() => vi.restoreAllMocks());

describe('downloadFile', () => {
  it('clicks a link to the text as a named file, then frees it', async () => {
    let blob: Blob | undefined;

    URL.createObjectURL = (b) => {
      blob = b as Blob;

      return 'blob:file';
    };

    URL.revokeObjectURL = vi.fn();

    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe('a.ics');
        expect(this.href).toBe('blob:file');
      });

    downloadFile('a.ics', 'BEGIN:VCALENDAR', 'text/calendar');

    expect(click).toHaveBeenCalledOnce();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:file');
    expect(blob?.type).toBe('text/calendar');
    expect(await blob?.text()).toBe('BEGIN:VCALENDAR');
  });
});
