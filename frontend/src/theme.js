// Design tokens taken from the approved mockups.
export const colors = {
  ink: '#161A2E',
  indigo: '#3340C4',
  indigoDark: '#2A35A8',
  indigoSoft: '#ECEEFF',
  saffron: '#FF8A3D',
  saffronSoft: '#FFEEE2',
  green: '#16B364',
  greenSoft: '#E4F7EE',
  red: '#E5484D',
  redSoft: '#FDECEC',
  purple: '#7A4FE0',
  paper: '#F4F5FA',
  card: '#FFFFFF',
  line: '#E6E8F0',
  text: '#1B2034',
  muted: '#7A809C',
  white: '#FFFFFF',
};

export const radius = { sm: 10, md: 13, lg: 16, xl: 18, pill: 999 };
export const space = (n) => n * 4;

export const shadow = {
  card: {
    shadowColor: '#161A2E',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  primary: {
    shadowColor: '#3340C4',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
};

// Section accent colors for charts/breakdowns.
export const sectionColor = (acc) =>
  acc >= 75 ? colors.green : acc >= 50 ? colors.saffron : colors.red;
