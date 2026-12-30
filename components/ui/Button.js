import Link from 'next/link';

// MZAZI TECH INC — the one button.
//
// Server-safe: no hooks, so it renders in server components and inside client
// ones alike. Loading is driven by the caller's own state, which keeps the
// spinner tied to a real request instead of a timer that lies.
//
//   <Button href="/products" variant="primary">Explore products</Button>
//   <Button variant="success" loading={submitting}>Confirm payment</Button>
//
// A button with neither `href` nor `onClick` still renders — but see the note at
// the bottom: the styleguide flags it, because a control that looks clickable and
// does nothing is worse than a missing one.

const VARIANTS = ['primary', 'secondary', 'success', 'danger', 'ghost'];
const SIZES = ['sm', 'md', 'lg'];

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  block = false,
  icon = null,
  iconRight = null,
  href,
  type = 'button',
  className = '',
  title,
  ...rest
}) {
  const safeVariant = VARIANTS.includes(variant) ? variant : 'primary';
  const safeSize = SIZES.includes(size) ? size : 'md';

  const classes = [
    'mz-btn',
    `mz-btn--${safeVariant}`,
    safeSize !== 'md' ? `mz-btn--${safeSize}` : '',
    block ? 'mz-btn--block' : '',
    !children && icon ? 'mz-btn--icon' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const shared = {
    className: classes,
    'aria-disabled': disabled || loading ? 'true' : undefined,
    'data-loading': loading ? 'true' : undefined,
    title: title || (!children && typeof icon !== 'undefined' ? title : title),
  };

  if (href && !disabled && !loading) {
    return (
      <Link href={href} {...shared} {...rest}>
        {icon}
        {children ? <span>{children}</span> : null}
        {iconRight}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      {...shared}
      {...rest}
    >
      {icon}
      {children ? <span>{children}</span> : null}
      {iconRight}
    </button>
  );
}
