// packages/shared/features/fabril/maestros/components/styles.ts
// Paleta y estilos compartidos (extraídos del dashboard HTML → RN).
// Single Source of Truth para consistencia visual.

export const PALETA = {
  creamBg: '#F8F7F4',      // fondo pantalla
  creamSoft: '#F3F2EF',    // fondo thead, hover rows
  creamTab: '#EFE6D8',     // tabs inactivos, badges neutros
  creamSand: '#E6D8C3',    // acentos, indicador activo
  creamBorder: '#E8E4DC',  // bordes tarjetas, inputs, tabla
  charcoal: '#181A18',     // texto principal, botones primarios
  slate: '#43524E',        // labels, tabs activos, iconos
  muted: '#6B6E6B',        // texto secundario, placeholders
  white: '#FFFFFF',
  // Badges semánticos (pastel)
  greenBg: '#E8F5E9', greenText: '#2E5A36',
  blueBg: '#E3F2FD', blueText: '#1E4E79',
  amberBg: '#FFF3E0', amberText: '#8A5300',
  roseBg: '#FFEBEE', roseText: '#8E2430',
  // Sombras
  shadowSoft: { shadowColor: '#181A18', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.035, shadowRadius: 10, elevation: 2 },
  shadowCard: { shadowColor: '#181A18', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.045, shadowRadius: 16, elevation: 4 },
} as const;

// Estilos base reutilizables (se extienden en cada componente)
export const BASE_STYLES = {
  card: {
    backgroundColor: PALETA.white,
    borderWidth: 1,
    borderColor: PALETA.creamBorder,
    borderRadius: 16,
    padding: 16,
    ...PALETA.shadowCard,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: PALETA.charcoal,
  },
  subtitle: {
    fontSize: 12,
    color: PALETA.muted,
    marginTop: 2,
  },
  badgeCount: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: PALETA.creamTab,
  },
  badgeCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: PALETA.charcoal,
  },
  input: {
    height: 44,
    backgroundColor: PALETA.creamBg,
    borderWidth: 1,
    borderColor: PALETA.creamBorder,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 14,
    color: PALETA.charcoal,
  },
  inputFocus: {
    borderColor: PALETA.slate,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    color: PALETA.slate,
    marginBottom: 4,
  },
  btnPrimary: {
    backgroundColor: PALETA.charcoal,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    ...PALETA.shadowSoft,
  },
  btnPrimaryText: {
    color: PALETA.white,
    fontSize: 14,
    fontWeight: '700',
  },
  btnSecondary: {
    backgroundColor: PALETA.white,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: PALETA.creamBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSecondaryText: {
    color: PALETA.charcoal,
    fontSize: 14,
    fontWeight: '600',
  },
  tableHead: {
    flexDirection: 'row',
    backgroundColor: PALETA.creamSoft,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: PALETA.creamBorder,
  },
  th: {
    fontSize: 11,
    fontWeight: '700',
    color: PALETA.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: PALETA.creamBorder,
    alignItems: 'center',
    gap: 8,
  },
  td: {
    fontSize: 13,
    color: PALETA.slate,
  },
  tdBold: {
    color: PALETA.charcoal,
    fontWeight: '700',
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: PALETA.muted,
    fontSize: 14,
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: PALETA.creamBorder,
    marginVertical: 16,
  },
} as const;