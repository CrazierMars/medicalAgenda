# MediReserve

Plataforma **multi-tenant** de reservas médicas: cada hospital o clínica (Organization) tiene su propio portal con URL, datos aislados y **colores de marca configurables**. Los pacientes buscan doctores por especialidad, enfermedad o síntoma, y reservan citas por bloques reales de disponibilidad.

Proyecto de práctica — CENFOTEC.

## Stack

| Capa | Tecnología |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions) — dev/build con `--webpack` |
| UI | React 19 · Tailwind CSS v4 (config CSS-first en `globals.css`) · componentes base [@base-ui/react](https://base-ui.com) estilo shadcn · lucide-react |
| Datos | Prisma 7 + SQLite vía driver adapter `@prisma/adapter-better-sqlite3` |
| Lenguaje | TypeScript estricto |

## Puesta en marcha

```bash
npm install
npm approve-scripts prisma @prisma/engines better-sqlite3   # npm 11 bloquea install-scripts por defecto
npx prisma migrate dev        # crea/actualiza prisma/dev.db
npx prisma db seed            # datos demo (o: npx tsx prisma/seed.ts)
npm run dev                   # http://localhost:3000
```

Comandos útiles: `npx tsc --noEmit` (tipos) · `npx eslint src` (lint) · `npx prisma studio` (inspeccionar la base).

### Particularidades de Prisma 7 en este repo

- La URL de conexión **no** va en `schema.prisma` (Prisma 7 lo prohíbe): vive en **`prisma.config.ts`** (`datasource.url` + `migrations.seed`), que carga `.env` con `dotenv/config`. `.env` → `DATABASE_URL="file:./prisma/dev.db"`.
- Todo `PrismaClient` **debe** recibir el adapter: ver `src/lib/prisma.ts` (singleton con `PrismaBetterSqlite3`) y `prisma/seed.ts`. Un `new PrismaClient()` a secas lanza `PrismaClientInitializationError`.
- SQLite no soporta `mode: "insensitive"`; `contains` usa LIKE (case-insensitive solo ASCII, no pliega acentos).

### Particularidades de @base-ui/react

- **No existe `asChild`** (patrón Radix). Composición vía prop `render`: `<Button render={<Link …/>}>`. Si lo renderizado no es `<button>`, pasar `nativeButton={false}`.
- `Select` necesita el mapa **`items`** en el Root para que el trigger muestre la etiqueta (sin él muestra el value crudo).
- `onValueChange` entrega `string | null`.
- `Dialog` y `Select` se **portalizan a `document.body`** — clave para el theming (ver abajo).

## Rutas

| Ruta | Qué es |
|---|---|
| `/` | Landing + selector de organizaciones (con punto del color de marca de cada una) |
| `/o/[slug]` | Home del portal de la organización (hero + accesos con contadores) |
| `/o/[slug]/doctores` | Lista de doctores con **búsqueda**: texto libre + filtros encadenados (categoría, especialidad, enfermedad, síntoma), todo en la URL |
| `/o/[slug]/doctores/guia` | **Guía de síntomas**: chips → condiciones probables (rankeadas por coincidencias) → doctores de la org |
| `/o/[slug]/doctores/[id]` | Perfil del doctor (bio, disponibilidad semanal, reseñas). Guard multi-tenant: un doctor de otra org bajo este slug → not-found |
| `/o/[slug]/agenda` | Citas de la org (filtro `?doctor=`) + diálogo "Nueva cita" con **reserva por bloques** |
| `/o/[slug]/config` | Colores de marca: pickers, preview en vivo, aviso de contraste WCAG |
| `/agenda`, `/doctores` | Rutas antiguas → redirect a `/` |

El portal tiene `loading.tsx`, `error.tsx` y `not-found.tsx` propios (mensajes en español).

## Arquitectura

### Multi-tenant por columna

Cada fila de negocio (Doctor, Patient, Assistant, Appointment) tiene `organizationId`; el aislamiento es filtrar por él. Los catálogos médicos (Category, Specialty, Condition, Symptom) son **compartidos** entre organizaciones. Guards en servidor: el perfil de doctor valida `organizationId` contra el slug, y `createAppointment` valida que doctor **y** paciente pertenezcan a la organización (anti-tampering).

### Theming por organización

- `OrgSettings.brandPrimary` y `brandAccent` (hex `#rrggbb`, con defaults).
- El layout del portal (`src/app/o/[slug]/layout.tsx`) inyecta un `<style>` con overrides **en `:root`** — no en un wrapper, porque Dialog/Select se portalizan fuera del layout y quedarían grises.
- Se sobreescriben 7 variables (`--primary`, `--primary-foreground`, `--ring`, `--accent(-foreground)`, `--secondary(-foreground)`); los neutros del tema base quedan intactos → legibilidad garantizada.
- Derivación en `src/lib/branding.ts`: foreground del primario por **contraste WCAG** (blanco/negro automático); accent y secondary por `color-mix()` hacia blanco/negro.
- Seguridad: los hex se validan con regex **al guardar y al renderizar** (se interpolan en un `<style>`; un valor inválido cae a defaults).
- La página `/config` muestra un aviso si el contraste queda bajo 4.5:1 (WCAG AA), sin bloquear el guardado.
- Dark mode: omitido a propósito (no hay toggle `.dark` en la app).

### Reserva por bloques y reglas de negocio

- `src/lib/slots.ts` calcula los bloques libres: `Availability` del doctor ese día de la semana, en pasos de `slotMinutes`, menos citas no canceladas que solapen; si es hoy, descarta bloques pasados.
- El diálogo (`appointment-dialog.tsx`) pide doctor + fecha → server action `fetchSlots` → grilla de bloques; distingue "no atiende ese día" de "no quedan horarios".
- `createAppointment` **re-valida todo en servidor** (el cliente no es confiable): pertenencia a la org, fecha no pasada, inicio < fin, y que el bloque siga libre (cubre la carrera de dos reservas simultáneas → anti doble-booking). Retorna `{ ok } | { ok: false, error }` con mensajes en español.
- Toda cita nace `pending`; los demás estados son transiciones posteriores (trabajo del asistente según el modelo).
- Privacidad mínima pre-auth: la lista de agenda **no muestra síntomas** y el motivo va en una línea discreta.

### Búsqueda de doctores

- Estado 100 % en `searchParams` (`?q=&cat=&esp=&enf=&sin=`) → compartible; ids inválidos dan lista vacía sin romper.
- ⚠️ Los cuatro filtros de catálogo generan cláusulas `specialties` de Prisma: se componen en un **array `AND`** (spreadearlas en un objeto las pisaría).
- `src/lib/catalog.ts` sirve el catálogo (~37 filas) en una estructura compacta; el cliente (`doctor-filters.tsx`) encadena las opciones y **poda** selecciones incompatibles al cambiar un filtro (orden determinista esp → enf → sin). Texto con debounce 350 ms vía `router.replace`.
- La guía (`/doctores/guia`) rankea condiciones por número de síntomas coincidentes y muestra los doctores de la org en esas especialidades; incluye disclaimer de que no sustituye diagnóstico.

## Modelo de datos (resumen)

```
Organization ─ OrgSettings (pago, requisitos, brandPrimary/brandAccent)
     │
     ├─ User (role: patient|doctor|assistant|org_admin|super_admin)
     │     ├─ Patient ─ MedicalHistory, Insurance, Favorite, Review
     │     ├─ Doctor ─ Availability (dayOfWeek, HH:mm, slotMinutes), specialties m-n
     │     └─ Assistant ─ doctors m-n, confirma citas
     │
     └─ Appointment (date, startTime/endTime, status, reason, symptoms,
                     attendanceConfirmed, confirmedBy, withInsurance)

Catálogo compartido:  Symptom ⇄ Condition ⇄ Specialty ⇄ Category  (m-n)
```

## Datos demo (seed)

Re-ejecutable (limpia y recrea). 2 organizaciones con marcas distintas:

- **Hospital San Rafael** (`/o/hospital-san-rafael`) — azul `#1d4ed8` · exige seguro e identidad · Dr. Vargas (Med. General), Dra. Solano (Gine/Obst), Dr. Mora (Cardiología) · asistente Rosa Núñez.
- **Clínica Vida Nueva** (`/o/clinica-vida-nueva`) — verde `#059669` · sin requisitos · Dra. Jiménez (Pediatría), Dr. Fernández (Dermatología), Dra. Castro (Psiquiatría/Psicología).

6 categorías, 8 especialidades, 10 condiciones, 13 síntomas, 2 pacientes, reseñas y 3 citas. Los `passwordHash` son placeholders hasta la Fase 2 (auth). Cadena demo de la guía: **Palpitaciones** → Arritmia/Ansiedad → en San Rafael: Dr. Mora.

## Estructura

```
medireserve/
├─ prisma/            schema.prisma · migrations/ · seed.ts · dev.db
├─ prisma.config.ts   URL de conexión + comando de seed (patrón Prisma 7)
└─ src/
   ├─ app/
   │  ├─ page.tsx                 selector de organizaciones
   │  ├─ o/[slug]/                portal: layout (marca), page, loading/error/not-found
   │  │  ├─ doctores/             lista+filtros · [id]/ perfil · guia/ síntomas
   │  │  ├─ agenda/               page + actions (fetchSlots, createAppointment)
   │  │  └─ config/               page + actions (updateBrandColors)
   │  └─ agenda/, doctores/       redirects a /
   ├─ components/
   │  ├─ ui/                      base-ui + Tailwind (button, dialog, select, …)
   │  ├─ org/                     org-header, org-nav, brand-config-form
   │  ├─ doctors/                 doctor-card, doctor-filters, symptom-chips
   │  └─ appointments/            appointment-dialog, agenda-filter
   └─ lib/
      ├─ prisma.ts                singleton con adapter better-sqlite3
      ├─ org.ts                   getOrgBySlug (React cache)
      ├─ branding.ts              colores de marca, contraste WCAG, CSS vars
      ├─ slots.ts                 bloques disponibles
      ├─ catalog.ts               catálogo médico serializable
      └─ utils.ts                 cn()
```

## Estado por fases

| Fase | Contenido | Estado |
|---|---|---|
| 1 | Schema multi-tenant + seed | ✅ |
| 3 | Doctores desde la base, perfil, agenda conectada, **búsqueda + filtros + guía de síntomas** | ✅ |
| — | Portales por organización, colores de marca, reserva por slots, reglas de citas, boundaries | ✅ |
| 2 | **Auth y roles** (login; los hash del seed son placeholders) | Pendiente |
| 4 | Agendar desde el perfil del doctor (preseleccionado en el diálogo) | Pendiente |

### Mapa de vistas por rol (para Fase 2)

| Rol | Vistas objetivo | Hoy |
|---|---|---|
| Paciente | buscar/reservar, "mis citas", favoritos, reseñas | el portal público es la vista paciente sin identidad |
| Doctor | su agenda, pacientes de sus citas | aproximado con `?doctor=` en la agenda |
| Asistente | cola de confirmación (`attendanceConfirmed`, `confirmationMethod`), seguro de la visita | schema listo, sin UI |
| Org admin | marca (ya en `/config`, sin gate), gestión de personal, pagos | solo colores |
| Super admin | gestión de organizaciones | la landing lista (solo lectura) |
