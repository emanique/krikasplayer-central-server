// Copyright (C) 2026 KriKas (KriKas Player)

// The source played last for each film and episode is kept in the account, so that Continue Watching
// opens it on any device. The apps write and read the same thing.

import { callAccounts } from './accounts';

type Source = { link?: string };
type Title = { type: string, id: string, videoId: string };

const TIMEOUT = 3000;
const PLAYER = '/player/';

/** `link` is what comes after #/player/: {stream}/{its add-on}/{meta add-on}/{type}/{id}/{video}. */
export const titleOf = (href: string): Title | null => {
    const start = href.indexOf(PLAYER);
    const segments = start === -1 ? [] : href.slice(start + PLAYER.length).split('?')[0].split('/');
    if (segments.length !== 6) {
        return null;
    }

    const [, , , type, id, videoId] = segments.map(decodeURIComponent);
    return { type, id, videoId };
};

export const saveLastSource = (authKey: string, link: string, stream: Stream, addon: string) => {
    const title = titleOf(`${PLAYER}${link}`);
    if (title === null || title.type === 'tv') {
        return;
    }

    const { infoHash, fileIdx, url, name, description, behaviorHints } = stream as Stream & {
        infoHash?: string, fileIdx?: number | null, url?: string, behaviorHints?: { filename?: string },
    };
    const sourceId = typeof infoHash === 'string' ? `${infoHash.toLowerCase()}:${fileIdx ?? ''}` : url ?? null;
    callAccounts('saveLastSource', {
        authKey,
        videoId: title.videoId,
        source: { link, sourceId, addon, name, description, fileName: behaviorHints?.filename ?? null },
    }).catch((error) => console.error('last source', error));
};

/** Link of the source played last on any device, or null when the account has none. */
export const lastHref = async (authKey: string | undefined, title: Title | null): Promise<string | null> => {
    if (typeof authKey !== 'string' || title === null) {
        return null;
    }

    try {
        const answer = await Promise.race([
            callAccounts('getLastSource', { authKey, videoId: title.videoId }),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), TIMEOUT)),
        ]);
        const link = (answer?.source as Source | null)?.link;
        const href = typeof link === 'string' ? `#${PLAYER}${link}` : null;
        return href !== null && titleOf(href)?.videoId === title.videoId ? href : null;
    } catch (_) {
        // A server before 1.1.2, or no answer: this device opens what it remembers.
        return null;
    }
};
