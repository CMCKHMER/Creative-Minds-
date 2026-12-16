import { AvatarBadge } from './AvatarBadge';
import { useAvatar } from '../hooks/useAvatar';

/** Avatar for another member in a shared surface. The caller controls visibility
 *  from the verified session state; the hook hides cached remote images too. */
export function MemberAvatar({ uid, name, size = 28, canView }: {
  uid: string;
  name: string;
  size?: number;
  canView: boolean;
}) {
  const avatar = useAvatar(uid, canView && Boolean(uid));
  return <AvatarBadge avatar={avatar} initial={name} size={size} toneClass="bg-cyan-300/15 text-cyan-100" />;
}
