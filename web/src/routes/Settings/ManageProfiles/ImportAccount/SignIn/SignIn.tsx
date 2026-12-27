// Copyright (C) 2017-2026 Smart code 203358507
// Changed for KriKas Player, 2026-12-27.

import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Group, RowButton } from '../../../components';
import Actions from '../Actions';
import Field from '../Field';
import TargetRow from '../TargetRow';
import styles from './SignIn.less';

type Props = {
    name: string,
    profile?: UserProfile,
    email: string,
    password: string,
    onEmail: (email: string) => void,
    onPassword: (password: string) => void,
    onChange: () => void,
    onImport: () => void,
};

const SignIn = ({ name, profile, email, password, onEmail, onPassword, onChange, onImport }: Props) => {
    const { t } = useTranslation();
    const canImport = email.trim() !== '' && password !== '';

    const onEmailChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => onEmail(event.target.value), [onEmail]);
    const onPasswordChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => onPassword(event.target.value), [onPassword]);

    return (
        <React.Fragment>
            <Group title={t('SETTINGS_IMPORT_ACCOUNT_TARGET')}>
                <TargetRow name={name} profile={profile} onChange={onChange} />
            </Group>
            <Group title={t('SETTINGS_IMPORT_ACCOUNT_SIGN_IN_WITH')} description={t('KK_IMPORT_LEAD')}>
                <div className={styles['fields']}>
                    <Field label={t('EMAIL')} type={'email'} autoComplete={'email'} value={email} onChange={onEmailChange} onSubmit={onImport} />
                    <Field label={t('PASSWORD')} type={'password'} autoComplete={'current-password'} value={password} onChange={onPasswordChange} onSubmit={onImport} />
                </div>
            </Group>
            <Actions>
                <RowButton variant={'primary'} label={t('SETTINGS_IMPORT_ACCOUNT_ACTION')} disabled={!canImport} onClick={onImport} />
            </Actions>
        </React.Fragment>
    );
};

export default SignIn;
