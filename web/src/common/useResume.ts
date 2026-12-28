import { useCallback, useRef } from 'react';
import { useNavigate } from 'react-router';
import { toPath } from 'stremio-router';
import { useCore } from 'stremio/core';
import useProfile from 'stremio/common/useProfile';
import { cachedHref, preferCached } from './cachedSource';
import { lastHref, titleOf } from './lastSource';

type Title = {
    type: string,
    id: string,
    videoId: string,
    /** Page to open when the server has nothing of the title. */
    otherwise: string,
};

/**
 * Opens the source played last with this account on any device, or else the link of the one remembered
 * here. When the server has more of another source of the same video in its cache, opens that one.
 * A title started on another device has no remembered source here: it is given as a Title.
 */
const useResume = () => {
    const core = useCore();
    const navigate = useNavigate();
    const { auth, settings } = useProfile();
    const opening = useRef(false);

    return useCallback(async (from: string | Title) => {
        if (opening.current) {
            return;
        }

        opening.current = true;
        const page = window.location.hash;
        const server = settings.streamingServerUrl;
        const last = await lastHref(auth?.key, typeof from === 'string' ? titleOf(from) : from);
        const remembered = last ?? (typeof from === 'string' ? from : null);
        const found = remembered !== null ?
            await preferCached(remembered, server, core.transport)
            :
            await cachedHref(server, from.type, from.id, from.videoId, core.transport) ?? from.otherwise;
        opening.current = false;
        // The person may have gone somewhere else in the meantime.
        if (window.location.hash === page) {
            navigate(toPath(found));
        }
    }, [core, navigate, auth?.key, settings.streamingServerUrl]);
};

export default useResume;
