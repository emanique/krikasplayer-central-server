// Copyright (C) 2017-2026 Smart code 203358507
// Changed for KriKas Player, 2026-12-27.

import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useCore } from 'stremio/core';
import { useProfiles } from 'stremio/common/useProfiles';
import { Avatar } from 'stremio/components';
import { Group, Row, RowButton } from '../components';
import useIdentity from '../useIdentity';
import useInstalled from '../useInstalled';
import PasswordRow from './PasswordRow';
import DeletionRow from './DeletionRow';
import ImportRow from './ImportRow';
import styles from './Account.less';

type Props = {
    profile: Profile,
    dataExport: {
        loading: boolean,
        start: () => void,
    },
};

const Account = ({ profile, dataExport }: Props) => {
    const { t } = useTranslation();
    const core = useCore();
    const installed = useInstalled();
    const { userProfiles } = useProfiles();

    const { name, avatarUrl, currentProfile, usesProfiles } = useIdentity(profile);
    const multi = (userProfiles?.length ?? 0) > 1;
    const switchable = usesProfiles && multi;
    const admin = currentProfile?.isMaster !== false;

    const onLogout = useCallback(() => {
        core.transport.dispatch({
            action: 'Ctx',
            args: {
                action: 'Logout'
            }
        });
    }, []);

    const identityHint = () => {
        if (profile.auth === null) return t('SETTINGS_ACCOUNT_GUEST_HINT');
        if (!admin) return installed ? t('SETTINGS_ACCOUNT_MEMBER_HINT_ON_DEVICE') : t('SETTINGS_ACCOUNT_MEMBER_HINT_IN_BROWSER');
        if (multi) return installed ? t('SETTINGS_LOG_OUT_ALL_PROFILES_ON_DEVICE') : t('SETTINGS_LOG_OUT_ALL_PROFILES_IN_BROWSER');
        return null;
    };

    const hint = identityHint();

    return (
        <React.Fragment>
            <Group>
                <div className={styles['identity']}>
                    <Avatar className={styles['avatar']} src={avatarUrl} />
                    <div className={styles['text']}>
                        <div className={styles['name']} title={name}>
                            {name}
                        </div>
                        {
                            hint &&
                                <div className={styles['hint']}>{hint}</div>
                        }
                    </div>
                    {
                        profile.auth !== null ?
                            <div className={styles['actions']}>
                                {
                                    switchable &&
                                        <RowButton icon={'replay'} label={t('USER_PROFILES_SWITCH_PROFILE')} href={'#/user-profiles'} />
                                }
                                <RowButton icon={'exit'} label={t('LOG_OUT')} onClick={onLogout} />
                            </div>
                            :
                            <RowButton variant={'primary'} label={`${t('LOG_IN')} / ${t('SIGN_UP')}`} href={'#/intro'} />
                    }
                </div>
            </Group>
            {
                profile?.auth?.user && admin &&
                    <Group title={t('PASSWORD')}>
                        <PasswordRow authKey={profile.auth.key} />
                    </Group>
            }
            {
                profile?.auth?.user &&
                    <Group title={t('SETTINGS_GROUP_YOUR_DATA')}>
                        <Row
                            rowId={'export'}
                            label={t('SETTINGS_DATA_EXPORT')}
                            description={multi ? t('SETTINGS_DATA_EXPORT_PROFILE_DESC', { name: currentProfile?.name ?? '' }) : t('WEBSITE_DATA_EXPORT_DESCRIPTION')}
                            stackOnPhone={true}
                        >
                            <RowButton label={t('SETTINGS_DATA_EXPORT_BUTTON')} disabled={dataExport.loading} onClick={dataExport.start} />
                        </Row>
                        <ImportRow authKey={profile.auth.key} />
                    </Group>
            }
            {
                profile?.auth?.user && admin &&
                    <Group className={styles['danger']}>
                        <DeletionRow authKey={profile.auth.key} onDeleted={onLogout} />
                    </Group>
            }
        </React.Fragment>
    );
};

export default Account;
