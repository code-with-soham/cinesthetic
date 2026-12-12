import React from 'react';

interface ContainerProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'header' | 'footer' | 'nav' | 'main';
  children: React.ReactNode;
}

/**
 * Global centered page container backed by CSS custom properties (--gutter-x, --container-max).
 * Mobile: 20px | Large mobile: 24px | Tablet: 32px | Laptop: 48px | Desktop: 64px | Max inner width: 1440px.
 */
export const Container: React.FC<ContainerProps> = ({
  as: Component = 'div',
  className = '',
  children,
  ...rest
}) => {
  return (
    <Component className={`cine-container ${className}`.trim()} {...rest}>
      {children}
    </Component>
  );
};
