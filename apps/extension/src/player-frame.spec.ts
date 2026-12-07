import { describe, expect, test, vi } from 'vitest';

import { handOffPlayer } from './player-frame';

const APP = 'https://animefork.com';

const KEY_URL =
  'https://stream.example/seg-key/AbCdEfGhIjKlMnOpQrStUvWxYz012345?v=2&w=1&token=t';

function playerPage(origin: string, { topLevel = false } = {}) {
  const postMessage = vi.fn();
  const parent = { postMessage };
  const listeners: ((event: {
    source: unknown;
    origin: string;
    data: unknown;
  }) => void)[] = [];
  const requested: string[] = [];
  const video = { muted: false, pause: vi.fn() };
  class PageXhr {
    responseType: XMLHttpRequestResponseType = '';
    status = 0;
    response: unknown = null;
    private url = '';
    private onLoadEnd = () => {};
    open(_method: string, url: string) {
      this.url = url;
    }
    addEventListener(_type: 'loadend', listener: () => void) {
      this.onLoadEnd = listener;
    }
    send() {
      requested.push(this.url);
      this.status = 200;
      this.response = new Uint8Array([1, 2, 3]).buffer;
      this.onLoadEnd();
    }
  }
  const page = {
    location: {
      hash: `#animefork-origin=${encodeURIComponent(origin)}`,
      origin: 'https://stream.example',
    },
    parent,
    XMLHttpRequest: PageXhr,
    addEventListener: (_type: 'message', listener: (typeof listeners)[0]) =>
      listeners.push(listener),
    top: {} as unknown,
    document: {
      scripts: [
        {
          src: 'https://stream.example/static/avs-loader.min.js?v=1.35.2',
          textContent: '',
        },
        { src: '', textContent: 'var id = "pl9"; var avsToken = "old.tok";' },
      ],
      querySelectorAll: () => [video],
    },
    _avsPv: 'ab12.cd34-ef5',
    _avsSk: 'tok.en',
  };
  page.top = topLevel ? page : {};
  const send = (event: { source: unknown; origin: string; data: unknown }) =>
    listeners.forEach((listener) => listener(event));
  return { page, postMessage, parent, send, requested, video };
}

describe('the player frame hand-off', () => {
  test('posts the page values to the allowed origin the fragment names', () => {
    const { page, postMessage } = playerPage('http://localhost:5180');

    handOffPlayer(page, ['http://localhost']);

    expect(postMessage).toHaveBeenCalledWith(
      {
        type: 'animefork:player',
        id: 'pl9',
        token: 'tok.en',
        pv: 'ab12.cd34-ef5',
        loaderVersion: '1.35.2',
      },
      'http://localhost:5180',
    );
  });

  test('posts nothing to an origin outside the allowlist or from a top-level page', () => {
    const outside = playerPage('https://animefork.com.evil.example');
    handOffPlayer(outside.page, [APP]);
    expect(outside.postMessage).not.toHaveBeenCalled();

    const topLevel = playerPage(APP, { topLevel: true });
    handOffPlayer(topLevel.page, [APP]);
    expect(topLevel.postMessage).not.toHaveBeenCalled();

    const framed = playerPage(APP);
    handOffPlayer(framed.page, [APP]);
    expect(framed.postMessage).toHaveBeenCalledOnce();
  });
});

describe('the player frame key loader', () => {
  test('answers a key request from the app with the bytes the page loads', () => {
    const { page, postMessage, parent, send, requested } = playerPage(APP);
    handOffPlayer(page, [APP]);

    send({
      source: parent,
      origin: APP,
      data: { type: 'animefork:key', id: 7, url: KEY_URL },
    });

    expect(requested).toEqual([KEY_URL]);
    const [reply, target, transfer] = postMessage.mock.lastCall!;
    expect(reply).toEqual({
      type: 'animefork:key',
      id: 7,
      status: 200,
      body: expect.any(ArrayBuffer),
    });
    expect(new Uint8Array(reply.body)).toEqual(new Uint8Array([1, 2, 3]));
    expect(target).toBe(APP);
    expect(transfer).toEqual([reply.body]);
  });

  test('ignores a request from another origin or for a URL that is not a key on the page origin', () => {
    const { page, postMessage, parent, send, requested } = playerPage(APP);
    handOffPlayer(page, [APP]);
    postMessage.mockClear();

    send({
      source: parent,
      origin: 'https://evil.example',
      data: { type: 'animefork:key', id: 1, url: KEY_URL },
    });
    send({
      source: parent,
      origin: APP,
      data: {
        type: 'animefork:key',
        id: 2,
        url: KEY_URL.replace('stream.example', 'evil.example'),
      },
    });
    send({
      source: parent,
      origin: APP,
      data: {
        type: 'animefork:key',
        id: 3,
        url: 'https://stream.example/playlist/pl9/playlist.m3u8',
      },
    });

    expect(requested).toEqual([]);
    expect(postMessage).not.toHaveBeenCalled();
  });

  test('pauses and mutes the hidden player once it has handed off', () => {
    const { page, video } = playerPage(APP);

    handOffPlayer(page, [APP]);

    expect(video.pause).toHaveBeenCalled();
    expect(video.muted).toBe(true);
  });
});
