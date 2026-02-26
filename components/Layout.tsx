
import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  title?: string;
}

const Layout: React.FC<LayoutProps> = ({ children, isDarkMode }) => {
  React.useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background-light dark:bg-background-dark transition-colors duration-300">
      <main className="flex-1 flex h-full overflow-hidden">
        {children}
      </main>
    </div>
  );
};

export default Layout;
