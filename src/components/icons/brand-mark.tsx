import { Icon, type IconProps } from './icon';

export type BrandMarkProps = Omit<IconProps, 'name' | 'variant' | 'active'>;

export function BrandMark({ size = 'md', ...props }: BrandMarkProps) {
  return <Icon {...props} name="spark" size={size} variant="bold" />;
}
