// Thème Mantine : police du système et palettes générées depuis couleurs.ts
import { createTheme, FileInput, MantineColorsTuple } from "@mantine/core";
import { COULEURS, RoleCouleur } from "./couleurs";
import { palette } from "./palette";

const POLICE_SYSTEME =
  'system-ui, -apple-system, "Segoe UI", Ubuntu, Cantarell, "Helvetica Neue", Arial, sans-serif';

const palettes = Object.fromEntries(
  Object.entries(COULEURS).map(([role, base]) => [role, palette(base)]),
) as Record<RoleCouleur, MantineColorsTuple>;

export const theme = createTheme({
  fontFamily: POLICE_SYSTEME,
  headings: { fontFamily: POLICE_SYSTEME, fontWeight: "600" },
  colors: palettes,
  primaryColor: "primaire",
  primaryShade: 6,
  defaultRadius: "md",
  components: {
    // Vide : pointillés (à remplir, pas désactivé). Rempli : bordure pleine et fond teinté
    FileInput: FileInput.extend({
      styles: (theme, props) => ({
        input: props.value
          ? { borderColor: theme.colors.primaire[6], backgroundColor: theme.colors.primaire[0] }
          : { borderStyle: "dashed", borderColor: theme.colors.neutre[4] },
        placeholder: { color: theme.colors.neutre[6] },
      }),
    }),
  },
});

export type { RoleCouleur };
