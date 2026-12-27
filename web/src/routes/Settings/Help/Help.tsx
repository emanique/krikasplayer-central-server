// Copyright (C) 2017-2026 Smart code 203358507
// Changed for KriKas Player, 2026-12-27.

import React, { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { usePlatform, useToast } from 'stremio/common';
import { Group, LinkRow, Row, RowButton } from '../components';
import styles from './Help.less';

type Props = {
    streamingServer: StreamingServer,
};

// GPL: the source is the one of this version, in our repository.
const SOURCE_CODE = `https://github.com/emanique/krikasplayer-central-server/tree/${/^v\d/.test(process.env.COMMIT_HASH ?? '') ? process.env.COMMIT_HASH : 'main'}`;

const Help = ({ streamingServer }: Props) => {
    const { t } = useTranslation();
    const { shell } = usePlatform();
    const toast = useToast();

    const versions = useMemo(() => {
        const settings = streamingServer?.settings?.type === 'Ready' ?
            streamingServer.settings.content as StreamingServerSettings : null;

        return [
            { id: 'vApp', label: t('SETTINGS_APP_VERSION'), value: process.env.VERSION, display: process.env.VERSION },
            { id: 'vBuild', label: t('SETTINGS_BUILD_VERSION'), value: process.env.COMMIT_HASH, display: process.env.COMMIT_HASH?.slice(0, 13) },
            ...(settings?.serverVersion ? [{ id: 'vServer', label: t('SETTINGS_SERVER_VERSION'), value: settings.serverVersion, display: settings.serverVersion }] : []),
            ...(typeof shell.state.version === 'string' ? [{ id: 'vShell', label: t('SETTINGS_SHELL_VERSION'), value: shell.state.version, display: shell.state.version }] : []),
        ];
    }, [t, streamingServer?.settings, shell.state.version]);

    const onCopyDetails = useCallback(() => {
        navigator.clipboard.writeText(versions.map(({ label, value }) => `${label}: ${value}`).join('\n'));

        toast.show({
            type: 'success',
            title: t('SETTINGS_VERSIONS_COPIED'),
            timeout: 2500,
        });
    }, [versions, t, toast]);

    return (
        <React.Fragment>
            <Group title={t('SETTINGS_GROUP_HELP')}>
                <LinkRow label={t('SETTINGS_SUPPORT')} href={'https://github.com/emanique/krikasplayer-central-server/issues'} />
            </Group>
            <Group title={t('ABOUT_STREMIO')}>
                <Row rowId={'appName'} label={'KriKas Player'} variant={'thin'}>
                    <div className={styles['value']}>{t('KRIKAS_COMPATIBLE')}</div>
                </Row>
                {
                    versions.map(({ id, label, value, display }) => (
                        <Row key={id} rowId={id} label={label} variant={'thin'}>
                            <div className={styles['value']} title={value}>{display}</div>
                        </Row>
                    ))
                }
                <Row rowId={'copyDetails'} variant={'end'}>
                    <RowButton label={t('SETTINGS_COPY_DETAILS')} onClick={onCopyDetails} />
                </Row>
            </Group>
            <Group title={t('SETTINGS_GROUP_LEGAL')}>
                <LinkRow label={`${t('TERMS_OF_SERVICE')} (Stremio)`} href={'https://www.stremio.com/tos'} />
                <LinkRow label={`${t('PRIVACY_POLICY')} (Stremio)`} href={'https://www.stremio.com/privacy'} />
                <LinkRow label={t('SETTINGS_SOURCE_CODE')} href={SOURCE_CODE} />
                <LinkRow label={t('KRIKAS_BASED_ON')} href={'https://github.com/Stremio/stremio-web'} />
                <LinkRow label={'Big Buck Bunny © 2008 Blender Foundation · CC BY 3.0'} href={'https://peach.blender.org/about/'} />
            </Group>
        </React.Fragment>
    );
};

export default Help;
