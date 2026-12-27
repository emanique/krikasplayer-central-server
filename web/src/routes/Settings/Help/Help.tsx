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
const REPOSITORY = 'https://github.com/emanique/krikasplayer-central-server';
const VERSION = /^v\d/.test(process.env.COMMIT_HASH ?? '') ? process.env.COMMIT_HASH : 'main';
const SOURCE_CODE = `${REPOSITORY}/tree/${VERSION}`;
// Who wrote what this is made of, with the notices that their licences ask for.
const CREDITS = `${REPOSITORY}/blob/${VERSION}/packaging/THIRD-PARTY.md`;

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
                <LinkRow label={t('SETTINGS_SUPPORT')} href={`${REPOSITORY}/issues`} />
                <LinkRow label={t('KK_TRUST_SERVER')} href={'/https'} />
            </Group>
            <Group title={t('ABOUT_STREMIO')}>
                <Row rowId={'appName'} label={'KriKas Player'} variant={'thin'}>
                    <div className={styles['value']}>KriKas</div>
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
                <LinkRow label={`${t('SETTINGS_SOURCE_CODE')} · GPL-2.0`} href={SOURCE_CODE} />
                <LinkRow label={t('KK_CREDITS')} href={CREDITS} />
                <LinkRow label={'Big Buck Bunny © 2008 Blender Foundation · CC BY 3.0'} href={'https://peach.blender.org/about/'} />
            </Group>
        </React.Fragment>
    );
};

export default Help;
