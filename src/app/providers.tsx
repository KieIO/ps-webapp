import type { ReactNode } from 'react';
import { ConfigProvider } from 'antd';
import type { ThemeConfig } from 'antd';

export const pokeslideTheme: ThemeConfig = {
  token: {
    // Figma Button-Primary is near-black; brand accent stays in CSS --color-primary.
    colorPrimary: '#121212',
    colorSuccess: '#3a9c4c',
    colorWarning: '#e37a02',
    colorError: '#ff5d47',
    colorInfo: '#0f73ff',

    colorBgBase: '#ffffff',
    colorBgLayout: '#f7f7f7',
    colorTextBase: '#121212',
    colorBorder: '#01010121',
    colorTextPlaceholder: 'rgba(1, 1, 1, 0.45)',

    borderRadius: 12,
    borderRadiusLG: 16,
    borderRadiusSM: 8,
    controlHeight: 40,
    controlHeightLG: 48,
    fontSize: 14,
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",

    boxShadow:
      '0 4px 8px -4px rgba(0,0,0,0.08), 0 1px 4px -2px rgba(0,0,0,0.12), 0 0 2px rgba(0,0,0,0.04)',
  },
  components: {
    Menu: {
      // Match $sidebar-width-collapsed (64px); Ant Design default is 80px (controlHeightLG * 2)
      collapsedWidth: 64,
      itemBorderRadius: 12,
      itemHeight: 44,
      itemSelectedBg: 'rgba(2, 2, 2, 0.07)',
      itemSelectedColor: '#121212',
      itemHoverBg: 'rgba(2, 2, 2, 0.05)',
      activeBarBorderWidth: 0,
      activeBarWidth: 0,
    },
    Button: {
      primaryShadow: '0 1px 1px 0 rgba(0, 0, 0, 0.04)',
      defaultShadow: '0 1px 1px 0 rgba(0, 0, 0, 0.04)',
      borderRadius: 12,
      borderRadiusLG: 1000,
      controlHeightLG: 48,
      fontWeight: 600,
    },
    Input: {
      borderRadius: 12,
      controlHeight: 40,
      paddingInline: 12,
      activeBorderColor: '#121212',
      hoverBorderColor: '#01010140',
      activeShadow: '0 0 0 2px rgba(18, 18, 18, 0.06)',
    },
    Select: {
      borderRadius: 12,
      controlHeight: 40,
      // Keep global placeholders muted; Projects filter overrides empty labels locally.
      colorBorder: '#e5e5e5',
      hoverBorderColor: '#d4d4d4',
      activeBorderColor: '#121212',
      // Match row-action menu: soft gray selected / instant hover (see _dropdown.scss).
      optionSelectedBg: 'rgba(2, 2, 2, 0.07)',
      optionActiveBg: 'rgba(2, 2, 2, 0.04)',
    },
    Table: {
      headerBg: 'transparent',
      headerColor: '#8c8c8c',
      rowHoverBg: 'rgba(2, 2, 2, 0.03)',
      borderColor: 'rgba(2, 2, 2, 0.07)',
      cellPaddingBlock: 12,
      cellPaddingInline: 12,
    },
  },
};

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ConfigProvider
      theme={pokeslideTheme}
      // Pick-from-list by default (Ant default is already false; explicit for clarity).
      // Do NOT set pagination.showSizeChanger here — that would force the size changer on
      // every table. Pass showSizeChanger: { showSearch: false } per table instead.
      select={{ showSearch: false }}
    >
      {children}
    </ConfigProvider>
  );
}
