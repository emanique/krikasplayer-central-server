// KriKas Player: the icons of the web player. Written by scripts/build-icons.mjs; webpack.config.js
// and tsconfig.json give this module to everything that asks for '@stremio/stremio-icons/react'.

/* eslint-disable react/prop-types */
import React from 'react';
import icons from './icons.json';

type Props = {
    className?: string;
    name: string;
};

type Icon = { viewBox: string, body: string };

const Icon = React.memo(React.forwardRef<SVGSVGElement, Props>(({ className, name }, ref) => {
    const icon = (icons as Record<string, Icon>)[name];
    return icon ?
        <svg ref={ref} className={className} viewBox={icon.viewBox} fill={'currentColor'} dangerouslySetInnerHTML={{ __html: icon.body }} />
        :
        null;
}));

Icon.displayName = 'Icon';

export default Icon;
