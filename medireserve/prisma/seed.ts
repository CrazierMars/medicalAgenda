// prisma/seed.ts — Datos de ejemplo para MediReserve (multi-tenant)
//
// Es re-ejecutable: limpia las tablas y vuelve a insertar todo.
// Ejecutar con:  npx prisma db seed   (o: npx tsx prisma/seed.ts)

import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
});
const prisma = new PrismaClient({ adapter });

// Todos los usuarios demo comparten la misma contraseña conceptual ("demo1234").
// El hash real se generará en la Fase 2 (auth); por ahora es un marcador.
const DEMO_HASH = "PLACEHOLDER_HASH_FASE_2";

// Helper: fecha a N días desde hoy (a medianoche)
const daysFromNow = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(0, 0, 0, 0);
  return d;
};

async function main() {
  console.log("Limpiando tablas...");
  // Orden inverso a las dependencias para respetar las llaves foráneas
  await prisma.appointment.deleteMany();
  await prisma.review.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.availability.deleteMany();
  await prisma.insurance.deleteMany();
  await prisma.medicalHistory.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.assistant.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.user.deleteMany();
  await prisma.orgSettings.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.specialty.deleteMany();
  await prisma.category.deleteMany();
  await prisma.condition.deleteMany();
  await prisma.symptom.deleteMany();

  // ----------------------------------------------------------
  // 1. ORGANIZACIONES (con configuración de pago DISTINTA)
  // ----------------------------------------------------------
  console.log("Creando organizaciones...");

  const hospitalSanRafael = await prisma.organization.create({
    data: {
      name: "Hospital San Rafael",
      slug: "hospital-san-rafael",
      hospitalName: "Hospital San Rafael",
      address: "Av. Central, San José, Costa Rica",
      settings: {
        create: {
          paymentMode: "onsite", // cobra en sitio
          requireInsurance: true,
          requireIdentity: true,
          currency: "CRC",
          brandPrimary: "#1d4ed8", // azul institucional
          brandAccent: "#0891b2", // cian
        },
      },
    },
  });

  const clinicaVidaNueva = await prisma.organization.create({
    data: {
      name: "Clínica Vida Nueva",
      slug: "clinica-vida-nueva",
      hospitalName: "Clínica Vida Nueva",
      address: "Heredia, Costa Rica",
      settings: {
        create: {
          paymentMode: "none", // no cobra por la app
          requireInsurance: false,
          requireIdentity: false,
          currency: "CRC",
          brandPrimary: "#059669", // verde
          brandAccent: "#d97706", // ámbar
        },
      },
    },
  });

  const orgs: Record<string, string> = {
    "hospital-san-rafael": hospitalSanRafael.id,
    "clinica-vida-nueva": clinicaVidaNueva.id,
  };

  // ----------------------------------------------------------
  // 2. ADMINISTRADORES
  // ----------------------------------------------------------
  console.log("Creando administradores...");

  // Super admin de plataforma (sin organización)
  await prisma.user.create({
    data: {
      email: "admin@medireserve.cr",
      passwordHash: DEMO_HASH,
      role: "super_admin",
    },
  });

  // Un org_admin por hospital
  await prisma.user.create({
    data: {
      email: "admin@sanrafael.cr",
      passwordHash: DEMO_HASH,
      role: "org_admin",
      organizationId: orgs["hospital-san-rafael"],
    },
  });
  await prisma.user.create({
    data: {
      email: "admin@vidanueva.cr",
      passwordHash: DEMO_HASH,
      role: "org_admin",
      organizationId: orgs["clinica-vida-nueva"],
    },
  });

  // ----------------------------------------------------------
  // 3. CATÁLOGOS COMPARTIDOS
  // ----------------------------------------------------------
  console.log("Creando catálogos...");

  const categories = [
    "Medicina General",
    "Salud de la Mujer",
    "Salud Infantil",
    "Salud Mental",
    "Corazón y Circulación",
    "Piel",
  ];
  for (const name of categories) {
    await prisma.category.create({ data: { name } });
  }

  // Especialidad → categoría
  const specialties: { name: string; category: string }[] = [
    { name: "Medicina General", category: "Medicina General" },
    { name: "Ginecología", category: "Salud de la Mujer" },
    { name: "Obstetricia", category: "Salud de la Mujer" },
    { name: "Pediatría", category: "Salud Infantil" },
    { name: "Psiquiatría", category: "Salud Mental" },
    { name: "Psicología", category: "Salud Mental" },
    { name: "Cardiología", category: "Corazón y Circulación" },
    { name: "Dermatología", category: "Piel" },
  ];
  for (const s of specialties) {
    await prisma.specialty.create({
      data: { name: s.name, category: { connect: { name: s.category } } },
    });
  }

  // Condición (enfermedad común) → especialidades que la tratan
  const conditions: { name: string; specialties: string[] }[] = [
    { name: "Gripe / Resfriado", specialties: ["Medicina General"] },
    { name: "Hipertensión", specialties: ["Cardiología", "Medicina General"] },
    { name: "Diabetes", specialties: ["Medicina General"] },
    { name: "Embarazo", specialties: ["Obstetricia", "Ginecología"] },
    { name: "Ansiedad", specialties: ["Psiquiatría", "Psicología"] },
    { name: "Depresión", specialties: ["Psiquiatría", "Psicología"] },
    { name: "Acné", specialties: ["Dermatología"] },
    { name: "Dermatitis", specialties: ["Dermatología"] },
    { name: "Arritmia", specialties: ["Cardiología"] },
    { name: "Infección urinaria", specialties: ["Medicina General", "Ginecología"] },
  ];
  for (const c of conditions) {
    await prisma.condition.create({
      data: {
        name: c.name,
        specialties: { connect: c.specialties.map((name) => ({ name })) },
      },
    });
  }

  // Síntoma → condiciones en que aparece
  const symptoms: { name: string; conditions: string[] }[] = [
    { name: "Fiebre", conditions: ["Gripe / Resfriado", "Infección urinaria"] },
    { name: "Tos", conditions: ["Gripe / Resfriado"] },
    { name: "Dolor de cabeza", conditions: ["Gripe / Resfriado", "Hipertensión", "Ansiedad"] },
    { name: "Fatiga", conditions: ["Diabetes", "Depresión"] },
    { name: "Mareo", conditions: ["Hipertensión", "Arritmia"] },
    { name: "Palpitaciones", conditions: ["Arritmia", "Ansiedad"] },
    { name: "Sed excesiva", conditions: ["Diabetes"] },
    { name: "Náuseas", conditions: ["Embarazo"] },
    { name: "Picazón", conditions: ["Dermatitis", "Acné"] },
    { name: "Manchas en la piel", conditions: ["Acné", "Dermatitis"] },
    { name: "Tristeza persistente", conditions: ["Depresión"] },
    { name: "Preocupación excesiva", conditions: ["Ansiedad"] },
    { name: "Ardor al orinar", conditions: ["Infección urinaria"] },
  ];
  for (const s of symptoms) {
    await prisma.symptom.create({
      data: {
        name: s.name,
        conditions: { connect: s.conditions.map((name) => ({ name })) },
      },
    });
  }

  // ----------------------------------------------------------
  // 4. DOCTORES (usuario + perfil + especialidades + disponibilidad)
  // ----------------------------------------------------------
  console.log("Creando doctores...");

  const doctors: {
    email: string;
    org: string;
    fullName: string;
    bio: string;
    fee: number;
    specialties: string[];
    availability: { dayOfWeek: number; startTime: string; endTime: string }[];
  }[] = [
    {
      email: "carlos.vargas@sanrafael.cr",
      org: "hospital-san-rafael",
      fullName: "Dr. Carlos Vargas",
      bio: "Médico general con 12 años de experiencia en atención primaria.",
      fee: 25000,
      specialties: ["Medicina General"],
      availability: [
        { dayOfWeek: 1, startTime: "08:00", endTime: "12:00" },
        { dayOfWeek: 3, startTime: "13:00", endTime: "17:00" },
      ],
    },
    {
      email: "maria.solano@sanrafael.cr",
      org: "hospital-san-rafael",
      fullName: "Dra. María Solano",
      bio: "Ginecóloga y obstetra, especialista en control prenatal.",
      fee: 40000,
      specialties: ["Ginecología", "Obstetricia"],
      availability: [
        { dayOfWeek: 2, startTime: "09:00", endTime: "13:00" },
        { dayOfWeek: 4, startTime: "09:00", endTime: "13:00" },
      ],
    },
    {
      email: "jose.mora@sanrafael.cr",
      org: "hospital-san-rafael",
      fullName: "Dr. José Mora",
      bio: "Cardiólogo enfocado en prevención y manejo de hipertensión.",
      fee: 45000,
      specialties: ["Cardiología"],
      availability: [{ dayOfWeek: 5, startTime: "08:00", endTime: "12:00" }],
    },
    {
      email: "ana.jimenez@vidanueva.cr",
      org: "clinica-vida-nueva",
      fullName: "Dra. Ana Jiménez",
      bio: "Pediatra con enfoque en desarrollo infantil y vacunación.",
      fee: 30000,
      specialties: ["Pediatría"],
      availability: [
        { dayOfWeek: 1, startTime: "13:00", endTime: "17:00" },
        { dayOfWeek: 2, startTime: "13:00", endTime: "17:00" },
      ],
    },
    {
      email: "luis.fernandez@vidanueva.cr",
      org: "clinica-vida-nueva",
      fullName: "Dr. Luis Fernández",
      bio: "Dermatólogo, tratamiento de acné y afecciones de la piel.",
      fee: 35000,
      specialties: ["Dermatología"],
      availability: [{ dayOfWeek: 3, startTime: "08:00", endTime: "12:00" }],
    },
    {
      email: "laura.castro@vidanueva.cr",
      org: "clinica-vida-nueva",
      fullName: "Dra. Laura Castro",
      bio: "Psiquiatra y terapeuta, manejo de ansiedad y depresión.",
      fee: 38000,
      specialties: ["Psiquiatría", "Psicología"],
      availability: [
        { dayOfWeek: 4, startTime: "14:00", endTime: "18:00" },
        { dayOfWeek: 5, startTime: "14:00", endTime: "18:00" },
      ],
    },
  ];

  const doctorIds: Record<string, string> = {};
  for (const d of doctors) {
    const user = await prisma.user.create({
      data: {
        email: d.email,
        passwordHash: DEMO_HASH,
        role: "doctor",
        organizationId: orgs[d.org],
        doctor: {
          create: {
            fullName: d.fullName,
            bio: d.bio,
            consultationFee: d.fee,
            organization: { connect: { id: orgs[d.org] } },
            specialties: { connect: d.specialties.map((name) => ({ name })) },
            availability: { create: d.availability.map((a) => ({ ...a })) },
          },
        },
      },
      include: { doctor: true },
    });
    doctorIds[d.email] = user.doctor!.id;
  }

  // ----------------------------------------------------------
  // 5. ASISTENTE (apoya a varios doctores del Hospital San Rafael)
  // ----------------------------------------------------------
  console.log("Creando asistente...");

  const assistantUser = await prisma.user.create({
    data: {
      email: "rosa.nunez@sanrafael.cr",
      passwordHash: DEMO_HASH,
      role: "assistant",
      organizationId: orgs["hospital-san-rafael"],
      assistant: {
        create: {
          fullName: "Rosa Núñez",
          phone: "8888-3333",
          organization: { connect: { id: orgs["hospital-san-rafael"] } },
          doctors: {
            connect: [
              { id: doctorIds["carlos.vargas@sanrafael.cr"] },
              { id: doctorIds["jose.mora@sanrafael.cr"] },
            ],
          },
        },
      },
    },
    include: { assistant: true },
  });
  const assistantId = assistantUser.assistant!.id;

  // ----------------------------------------------------------
  // 6. PACIENTES (usuario + expediente + historial + seguro)
  // ----------------------------------------------------------
  console.log("Creando pacientes...");

  const patientIds: Record<string, string> = {};

  // Paciente en Hospital San Rafael (org exige seguro e identidad)
  const p1 = await prisma.user.create({
    data: {
      email: "pedro.rojas@correo.cr",
      passwordHash: DEMO_HASH,
      role: "patient",
      organizationId: orgs["hospital-san-rafael"],
      patient: {
        create: {
          fullName: "Pedro Rojas",
          birthDate: new Date("1990-05-14"),
          phone: "8888-1111",
          prefEmail: true,
          prefWhatsapp: true,
          identityVerified: true,
          termsAcceptedAt: new Date(),
          organization: { connect: { id: orgs["hospital-san-rafael"] } },
          medicalHistory: {
            create: {
              allergies: "Penicilina",
              medications: "Losartán 50mg",
              conditions: "Hipertensión",
              notes: "Control de presión cada 3 meses.",
            },
          },
          insurance: {
            create: {
              provider: "INS",
              policyNumber: "POL-2025-0001",
              verified: true,
            },
          },
        },
      },
    },
    include: { patient: true },
  });
  patientIds[p1.email] = p1.patient!.id;

  // Paciente en Clínica Vida Nueva (org no exige seguro)
  const p2 = await prisma.user.create({
    data: {
      email: "sofia.mendez@correo.cr",
      passwordHash: DEMO_HASH,
      role: "patient",
      organizationId: orgs["clinica-vida-nueva"],
      patient: {
        create: {
          fullName: "Sofía Méndez",
          birthDate: new Date("1995-11-02"),
          phone: "8888-2222",
          prefEmail: true,
          prefSms: true,
          termsAcceptedAt: new Date(),
          organization: { connect: { id: orgs["clinica-vida-nueva"] } },
          medicalHistory: {
            create: {
              allergies: "Ninguna",
              notes: "Sin antecedentes relevantes.",
            },
          },
        },
      },
    },
    include: { patient: true },
  });
  patientIds[p2.email] = p2.patient!.id;

  // ----------------------------------------------------------
  // 7. FAVORITOS
  // ----------------------------------------------------------
  console.log("Creando favoritos...");
  await prisma.favorite.create({
    data: {
      patientId: patientIds["pedro.rojas@correo.cr"],
      doctorId: doctorIds["jose.mora@sanrafael.cr"],
    },
  });
  await prisma.favorite.create({
    data: {
      patientId: patientIds["sofia.mendez@correo.cr"],
      doctorId: doctorIds["luis.fernandez@vidanueva.cr"],
    },
  });

  // ----------------------------------------------------------
  // 8. RESEÑAS  (luego recalculamos el promedio del doctor)
  // ----------------------------------------------------------
  console.log("Creando reseñas...");
  const reviews: { patient: string; doctor: string; rating: number; comment: string }[] = [
    { patient: "pedro.rojas@correo.cr", doctor: "jose.mora@sanrafael.cr", rating: 5, comment: "Excelente atención, muy claro." },
    { patient: "pedro.rojas@correo.cr", doctor: "carlos.vargas@sanrafael.cr", rating: 4, comment: "Buen trato, algo de espera." },
    { patient: "sofia.mendez@correo.cr", doctor: "luis.fernandez@vidanueva.cr", rating: 5, comment: "Resolvió mi problema de piel rápido." },
    { patient: "sofia.mendez@correo.cr", doctor: "ana.jimenez@vidanueva.cr", rating: 4, comment: "Muy amable con los niños." },
  ];
  for (const r of reviews) {
    await prisma.review.create({
      data: {
        patientId: patientIds[r.patient],
        doctorId: doctorIds[r.doctor],
        rating: r.rating,
        comment: r.comment,
      },
    });
  }

  // Recalcular ratingAvg de cada doctor a partir de sus reseñas
  console.log("Recalculando puntuaciones...");
  for (const doctorId of Object.values(doctorIds)) {
    const agg = await prisma.review.aggregate({
      where: { doctorId },
      _avg: { rating: true },
    });
    await prisma.doctor.update({
      where: { id: doctorId },
      data: { ratingAvg: agg._avg.rating ?? 0 },
    });
  }

  // ----------------------------------------------------------
  // 9. CITAS  (una ya confirmada por la asistente Rosa Núñez)
  // ----------------------------------------------------------
  console.log("Creando citas...");
  const appointments: {
    patient: string;
    doctor: string;
    org: string;
    days: number;
    startTime: string;
    endTime: string;
    status: string;
    reason: string;
    symptoms: string;
    attendanceConfirmed?: boolean;
    confirmedByAssistant?: boolean;
    confirmationMethod?: string;
    withInsurance?: boolean;
  }[] = [
    {
      patient: "pedro.rojas@correo.cr",
      doctor: "jose.mora@sanrafael.cr",
      org: "hospital-san-rafael",
      days: 3,
      startTime: "08:00",
      endTime: "08:30",
      status: "confirmed",
      reason: "Control de presión arterial",
      symptoms: "Mareo ocasional",
      // Confirmada por la asistente
      attendanceConfirmed: true,
      confirmedByAssistant: true,
      confirmationMethod: "whatsapp",
      withInsurance: true,
    },
    {
      patient: "pedro.rojas@correo.cr",
      doctor: "carlos.vargas@sanrafael.cr",
      org: "hospital-san-rafael",
      days: 7,
      startTime: "09:00",
      endTime: "09:30",
      status: "pending",
      reason: "Consulta general",
      symptoms: "Fatiga",
      // Aún sin confirmar (tarea pendiente de la asistente)
    },
    {
      patient: "sofia.mendez@correo.cr",
      doctor: "luis.fernandez@vidanueva.cr",
      org: "clinica-vida-nueva",
      days: 2,
      startTime: "08:30",
      endTime: "09:00",
      status: "confirmed",
      reason: "Revisión de acné",
      symptoms: "Manchas en la piel, picazón",
    },
  ];
  for (const a of appointments) {
    await prisma.appointment.create({
      data: {
        organizationId: orgs[a.org],
        patientId: patientIds[a.patient],
        doctorId: doctorIds[a.doctor],
        date: daysFromNow(a.days),
        startTime: a.startTime,
        endTime: a.endTime,
        status: a.status,
        reason: a.reason,
        symptoms: a.symptoms,
        attendanceConfirmed: a.attendanceConfirmed ?? false,
        confirmedAt: a.attendanceConfirmed ? new Date() : null,
        confirmedById: a.confirmedByAssistant ? assistantId : null,
        confirmationMethod: a.confirmationMethod ?? null,
        withInsurance: a.withInsurance ?? null,
      },
    });
  }

  console.log("Seed completado.");
  console.log(`   Organizaciones: 2`);
  console.log(`   Doctores: ${doctors.length}`);
  console.log(`   Asistentes: 1 (Rosa Núñez → Dr. Vargas, Dr. Mora)`);
  console.log(`   Pacientes: 2`);
  console.log(`   Categorías: ${categories.length}, Especialidades: ${specialties.length}`);
  console.log(`   Condiciones: ${conditions.length}, Síntomas: ${symptoms.length}`);
  console.log(`   Citas: ${appointments.length} (1 confirmada por asistente)`);
}

main()
  .catch((e) => {
    console.error("Error en el seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });