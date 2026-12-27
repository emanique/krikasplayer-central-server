// Copyright (C) 2017-2026 Smart code 203358507
// Changed for KriKas Player, 2026-12-27.

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Group } from '../components';
import NavigationStylePicker from './NavigationStylePicker';

type Props = {
    profile: Profile;
};

const Appearance = ({ profile }: Props) => {
    const { t } = useTranslation();

    return (
        <Group rowId={'navigationStyle'} title={t('SETTINGS_NAVIGATION_STYLE')} padded={true}>
            <NavigationStylePicker profile={profile} />
        </Group>
    );
};

Appearance.displayName = 'Appearance';

export default Appearance;
