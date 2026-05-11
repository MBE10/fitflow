import { Drawer } from 'expo-router/drawer';
import CustomDrawerContent from '@/components/CustomDrawer';
import { useAuth } from '@/contexts/AuthContext';
import { Redirect } from 'expo-router';

export default function DrawerLayout() {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user) return <Redirect href="/(auth)/login" />;

  return (
    <Drawer
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerType: 'slide',
        drawerStyle: { width: 280 },
        overlayColor: 'rgba(0,0,0,0.6)',
      }}
    >
      <Drawer.Screen name="(tabs)" />
    </Drawer>
  );
}
