import type { ThemeConfig } from 'antd';

export const colors = {
  ink: '#101828',
  muted: '#5B6577',
  line: '#E4E7EE',
  page: '#F4F5F9',
  brand: '#2447F9',
  lime: '#D6F24B',
};

export const theme: ThemeConfig = {
  token: {
    colorPrimary: colors.brand,
    colorInfo: colors.brand,
    colorSuccess: '#0B8F5E',
    colorWarning: '#C77700',
    colorError: '#D0342C',
    colorText: colors.ink,
    colorTextSecondary: colors.muted,
    colorBorder: '#D3D8E3',
    colorBorderSecondary: colors.line,
    colorBgLayout: colors.page,
    fontFamily: "'Onest Variable', system-ui, -apple-system, 'Segoe UI', sans-serif",
    fontSize: 15,
    borderRadius: 12,
    borderRadiusLG: 18,
    controlHeight: 42,
    controlHeightLG: 50,
    controlHeightSM: 32,
  },
  components: {
    Button: { fontWeight: 600, primaryShadow: 'none', defaultShadow: 'none' },
    Card: { bodyPadding: 20 },
    Segmented: { itemSelectedColor: colors.ink, trackPadding: 4 },
    Table: { headerBg: 'transparent', headerColor: colors.muted },
    Form: { itemMarginBottom: 18, verticalLabelPadding: '0 0 6px' },
  },
};
