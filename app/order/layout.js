import RouteGuard from '../../components/RouteGuard';

export default function OrderLayout({ children }) {
  return <RouteGuard requiredRole="buyer">{children}</RouteGuard>;
}
