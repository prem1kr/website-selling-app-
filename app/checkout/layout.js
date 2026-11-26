import RouteGuard from '../../components/RouteGuard';

export default function CheckoutLayout({ children }) {
  return <RouteGuard requiredRole="buyer">{children}</RouteGuard>;
}
