// Copyright (C) 2026 KriKas (KriKas Player)

import React, { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCore } from 'stremio/core';
import { useToast } from 'stremio/common';
import { callAccounts } from 'stremio/common/accounts';
import { Row, RowButton } from '../components';

type Props = {
    authKey: string,
};

const ImportRow = ({ authKey }: Props) => {
    const { t } = useTranslation();
    const core = useCore();
    const toast = useToast();
    const inputRef = useRef<HTMLInputElement>(null);
    const [loading, setLoading] = useState(false);

    const onChoose = useCallback(() => inputRef.current?.click(), []);

    const onFile = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
        const input = event.currentTarget;
        const file = input.files?.[0];
        if (!file) return;

        setLoading(true);
        try {
            const data = await file.text().then(JSON.parse).catch(() => {
                throw new Error(t('KK_IMPORT_FILE_BAD'));
            });
            const { libraryItems, addons } = await callAccounts('importData', { authKey, data });
            core.transport.dispatch({ action: 'Ctx', args: { action: 'PullAddonsFromAPI' } });
            core.transport.dispatch({ action: 'Ctx', args: { action: 'SyncLibraryWithAPI' } });
            toast.show({ type: 'success', title: t('KK_IMPORT_FILE_DONE', { items: libraryItems, addons }), timeout: 4000 });
        } catch (error) {
            toast.show({ type: 'error', title: t('KK_IMPORT_FILE'), message: (error as Error).message, timeout: 6000 });
        }
        input.value = '';
        setLoading(false);
    }, [authKey, core, toast, t]);

    return (
        <Row rowId={'import'} label={t('KK_IMPORT_FILE')} description={t('KK_IMPORT_FILE_DESC')} stackOnPhone={true}>
            <input ref={inputRef} type={'file'} accept={'.json,application/json'} hidden={true} onChange={onFile} />
            <RowButton label={t('KK_IMPORT_FILE_BUTTON')} disabled={loading} onClick={onChoose} />
        </Row>
    );
};

export default ImportRow;
