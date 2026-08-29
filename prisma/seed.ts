import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Memulai seeding database dengan data SMK realistis...');

  const hashedPassword = await bcrypt.hash('password123', 10);

  // 1. Master Tingkat
  await prisma.level.createMany({
    data: [{ name: 'X' }, { name: 'XI' }, { name: 'XII' }],
    skipDuplicates: true,
  });

  // 2. Master Jurusan (PPLG, BRP, DKV)
  await prisma.major.createMany({
    data: [
      { name: 'PPLG' }, // Pengembangan Perangkat Lunak dan Gim
      { name: 'BRP' },  // Bisnis Retail Pemasaran
      { name: 'DKV' },  // Desain Komunikasi Visual
    ],
    skipDuplicates: true,
  });

  // 3. Master Mata Pelajaran
  await prisma.subject.createMany({
    data: [
      { name: 'Matematika' },
      { name: 'Bahasa Indonesia' },
      { name: 'Bahasa Inggris' },
      { name: 'Pemrograman Web' },
      { name: 'Pemrograman Berorientasi Objek' },
      { name: 'Basis Data' },
      { name: 'Pemasaran Digital' },
      { name: 'Administrasi Server' },
      { name: 'Desain Grafis' },
      { name: 'Fotografi' },
    ],
    skipDuplicates: true,
  });

  // Ambil ID untuk relasi
  const levels = await prisma.level.findMany();
  const majors = await prisma.major.findMany();
  const subjects = await prisma.subject.findMany();

  const levelX = levels.find(l => l.name === 'X')!;
  const levelXI = levels.find(l => l.name === 'XI')!;
  const levelXII = levels.find(l => l.name === 'XII')!;
  const majorPPLG = majors.find(m => m.name === 'PPLG')!;
  const majorBRP = majors.find(m => m.name === 'BRP')!;
  const majorDKV = majors.find(m => m.name === 'DKV')!;

  const subjMath = subjects.find(s => s.name === 'Matematika')!;
  const subjIndo = subjects.find(s => s.name === 'Bahasa Indonesia')!;
  const subjEnglish = subjects.find(s => s.name === 'Bahasa Inggris')!;
  const subjWeb = subjects.find(s => s.name === 'Pemrograman Web')!;
  const subjOOP = subjects.find(s => s.name === 'Pemrograman Berorientasi Objek')!;
  const subjDB = subjects.find(s => s.name === 'Basis Data')!;
  const subjMarketing = subjects.find(s => s.name === 'Pemasaran Digital')!;
  const subjServer = subjects.find(s => s.name === 'Administrasi Server')!;
  const subjDesign = subjects.find(s => s.name === 'Desain Grafis')!;
  const subjPhoto = subjects.find(s => s.name === 'Fotografi')!;

  // 4. Master Kelas
  // Format: X PPLG 1-5, X BRP 1-3, X DKV 1-3 (dan seterusnya untuk XI, XII)
  const classConfigs = [
    // Kelas X
    { level: levelX, major: majorPPLG, count: 5 },
    { level: levelX, major: majorBRP, count: 3 },
    { level: levelX, major: majorDKV, count: 3 },
    // Kelas XI
    { level: levelXI, major: majorPPLG, count: 5 },
    { level: levelXI, major: majorBRP, count: 3 },
    { level: levelXI, major: majorDKV, count: 3 },
    // Kelas XII
    { level: levelXII, major: majorPPLG, count: 5 },
    { level: levelXII, major: majorBRP, count: 3 },
    { level: levelXII, major: majorDKV, count: 3 },
  ];

  for (const config of classConfigs) {
    for (let i = 1; i <= config.count; i++) {
      await prisma.class.upsert({
        where: {
          name_levelId_majorId: {
            name: String(i),
            levelId: config.level.id,
            majorId: config.major.id,
          },
        },
        update: {},
        create: {
          name: String(i),
          levelId: config.level.id,
          majorId: config.major.id,
        },
      });
    }
  }

  // Ambil kelas spesifik untuk demo
  const classes = await prisma.class.findMany();
  const classXPPLG1 = classes.find(c => c.levelId === levelX.id && c.majorId === majorPPLG.id && c.name === '1')!;
  const classXIBRP2 = classes.find(c => c.levelId === levelXI.id && c.majorId === majorBRP.id && c.name === '2')!;
  const classXIIPPLG3 = classes.find(c => c.levelId === levelXII.id && c.majorId === majorPPLG.id && c.name === '3')!;
  const classXIDKV1 = classes.find(c => c.levelId === levelX.id && c.majorId === majorDKV.id && c.name === '1')!;

  // 5. Users
  // Admin
  await prisma.user.upsert({
    where: { email: 'admin@sekolah.sch.id' },
    update: {},
    create: {
      name: 'Administrator Sekolah',
      email: 'admin@sekolah.sch.id',
      password: hashedPassword,
      role: 'ADMIN',
    },
  });

  // Guru PPLG
  await prisma.user.upsert({
    where: { email: 'budi.pplg@sekolah.sch.id' },
    update: {},
    create: {
      name: 'Budi Santoso, S.Kom',
      email: 'budi.pplg@sekolah.sch.id',
      password: hashedPassword,
      role: 'TEACHER',
      taughtSubjects: { connect: [{ id: subjWeb.id }, { id: subjOOP.id }, { id: subjDB.id }] },
    },
  });

  // Guru BRP
  await prisma.user.upsert({
    where: { email: 'siti.brp@sekolah.sch.id' },
    update: {},
    create: {
      name: 'Siti Rahayu, S.E',
      email: 'siti.brp@sekolah.sch.id',
      password: hashedPassword,
      role: 'TEACHER',
      taughtSubjects: { connect: [{ id: subjMarketing.id }, { id: subjIndo.id }] },
    },
  });

  // Guru DKV
  await prisma.user.upsert({
    where: { email: 'andi.dkv@sekolah.sch.id' },
    update: {},
    create: {
      name: 'Andi Pratama, S.Ds',
      email: 'andi.dkv@sekolah.sch.id',
      password: hashedPassword,
      role: 'TEACHER',
      taughtSubjects: { connect: [{ id: subjDesign.id }, { id: subjPhoto.id }] },
    },
  });

  // Guru Umum (Matematika, B. Inggris)
  await prisma.user.upsert({
    where: { email: 'dewi.umum@sekolah.sch.id' },
    update: {},
    create: {
      name: 'Dewi Lestari, S.Pd',
      email: 'dewi.umum@sekolah.sch.id',
      password: hashedPassword,
      role: 'TEACHER',
      taughtSubjects: { connect: [{ id: subjMath.id }, { id: subjEnglish.id }] },
    },
  });

  // Siswa (distribusi ke berbagai kelas)
  const studentsData = [
    // X PPLG 1
    { name: 'Ahmad Rizki', email: 'ahmad.rizki@sekolah.sch.id', classId: classXPPLG1.id },
    { name: 'Bambang Pamungkas', email: 'bambang.p@sekolah.sch.id', classId: classXPPLG1.id },
    { name: 'Citra Kirana', email: 'citra.k@sekolah.sch.id', classId: classXPPLG1.id },
    // XI BRP 2
    { name: 'Dewi Sartika', email: 'dewi.s@sekolah.sch.id', classId: classXIBRP2.id },
    { name: 'Eko Prasetyo', email: 'eko.p@sekolah.sch.id', classId: classXIBRP2.id },
    // XII PPLG 3
    { name: 'Fajar Nugroho', email: 'fajar.n@sekolah.sch.id', classId: classXIIPPLG3.id },
    { name: 'Gita Gutawa', email: 'gita.g@sekolah.sch.id', classId: classXIIPPLG3.id },
    { name: 'Hendra Setiawan', email: 'hendra.s@sekolah.sch.id', classId: classXIIPPLG3.id },
    // X DKV 1
    { name: 'Indah Permata', email: 'indah.p@sekolah.sch.id', classId: classXIDKV1.id },
    { name: 'Joko Susilo', email: 'joko.s@sekolah.sch.id', classId: classXIDKV1.id },
  ];

  for (const s of studentsData) {
    await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: { ...s, password: hashedPassword, role: 'STUDENT' },
    });
  }

  // Ambil user untuk relasi
  const teacherBudi = (await prisma.user.findUnique({ where: { email: 'budi.pplg@sekolah.sch.id' } }))!;
  const teacherSiti = (await prisma.user.findUnique({ where: { email: 'siti.brp@sekolah.sch.id' } }))!;
  const studentAhmad = (await prisma.user.findUnique({ where: { email: 'ahmad.rizki@sekolah.sch.id' } }))!;
  const studentBambang = (await prisma.user.findUnique({ where: { email: 'bambang.p@sekolah.sch.id' } }))!;
  const studentCitra = (await prisma.user.findUnique({ where: { email: 'citra.k@sekolah.sch.id' } }))!;
  const studentDewi = (await prisma.user.findUnique({ where: { email: 'dewi.s@sekolah.sch.id' } }))!;
  const studentFajar = (await prisma.user.findUnique({ where: { email: 'fajar.n@sekolah.sch.id' } }))!;

  // 6. Tasks
  const task1 = await prisma.task.upsert({
    where: { id: 'task-web-xpplg1' },
    update: {},
    create: {
      id: 'task-web-xpplg1',
      title: 'Membuat Halaman HTML & CSS Dasar',
      instructions: 'Buat file index.html dan style.css sederhana berisi biodata diri. Upload kedua file tersebut dalam format .zip.',
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      subjectId: subjWeb.id,
      targetClassId: classXPPLG1.id,
      creatorId: teacherBudi.id,
      targetStudentIds: [studentAhmad.id, studentBambang.id, studentCitra.id],
    },
  });

  const task2 = await prisma.task.upsert({
    where: { id: 'task-marketing-xibrp2' },
    update: {},
    create: {
      id: 'task-marketing-xibrp2',
      title: 'Analisis Strategi Pemasaran Digital UMKM',
      instructions: 'Pilih satu UMKM lokal, analisis strategi pemasaran digital mereka, dan buat laporan dalam format PDF.',
      deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      subjectId: subjMarketing.id,
      targetClassId: classXIBRP2.id,
      creatorId: teacherSiti.id,
      targetStudentIds: [studentDewi.id],
    },
  });

  const task3 = await prisma.task.upsert({
    where: { id: 'task-db-xiipplg3' },
    update: {},
    create: {
      id: 'task-db-xiipplg3',
      title: 'Desain Database Toko Online',
      instructions: 'Buat diagram ERD dan implementasikan database MySQL untuk toko online minimal 5 tabel. Sertakan screenshot dan file .sql.',
      deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      subjectId: subjDB.id,
      targetClassId: classXIIPPLG3.id,
      creatorId: teacherBudi.id,
      targetStudentIds: [studentFajar.id],
    },
  });

  // 7. Submissions (Campuran Status untuk Demo)
  // Approved
  await prisma.submission.upsert({
    where: { taskId_studentId: { taskId: task1.id, studentId: studentAhmad.id } },
    update: {},
    create: {
      taskId: task1.id,
      studentId: studentAhmad.id,
      proofType: 'FILE',
      proofUrl: 'https://utfs.io/f/demo-ahmad-web.zip',
      proofFile: 'web-biodata-ahmad.zip',
      status: 'APPROVED',
      feedback: 'Kode HTML dan CSS sudah sangat rapi. Penggunaan flexbox juga sudah tepat. Pertahankan!',
      verifiedAt: new Date(),
      verifierId: teacherBudi.id,
    },
  });

  // Rejected (untuk demo resubmission)
  await prisma.submission.upsert({
    where: { taskId_studentId: { taskId: task1.id, studentId: studentBambang.id } },
    update: {},
    create: {
      taskId: task1.id,
      studentId: studentBambang.id,
      proofType: 'URL',
      proofUrl: 'https://drive.google.com/demo-bambang',
      status: 'REJECTED',
      feedback: 'File CSS belum terhubung dengan HTML. Tolong perbaiki tag <link> dan kumpulkan ulang.',
      verifiedAt: new Date(),
      verifierId: teacherBudi.id,
    },
  });

  // Pending
  await prisma.submission.upsert({
    where: { taskId_studentId: { taskId: task1.id, studentId: studentCitra.id } },
    update: {},
    create: {
      taskId: task1.id,
      studentId: studentCitra.id,
      proofType: 'URL',
      proofUrl: 'https://github.com/citra/biodata-web',
      status: 'PENDING',
      notes: 'Pak, saya upload ke GitHub karena filenya cukup besar.',
    },
  });

  // Pending lainnya
  await prisma.submission.upsert({
    where: { taskId_studentId: { taskId: task2.id, studentId: studentDewi.id } },
    update: {},
    create: {
      taskId: task2.id,
      studentId: studentDewi.id,
      proofType: 'FILE',
      proofUrl: 'https://utfs.io/f/demo-dewi-marketing.pdf',
      proofFile: 'analisis-umkm-dewi.pdf',
      status: 'PENDING',
      notes: 'Bu, saya analisis UMKM kopi lokal di dekat sekolah.',
    },
  });

  console.log('✅ Seeding berhasil!');
  console.log('📊 Statistik Data:');
  console.log(`   - 3 Tingkat (X, XI, XII)`);
  console.log(`   - 3 Jurusan (PPLG, BRP, DKV)`);
  console.log(`   - 33 Kelas total`);
  console.log(`   - 10 Mata Pelajaran`);
  console.log(`   - 5 Guru`);
  console.log(`   - 10 Siswa`);
  console.log(`   - 3 Tugas`);
  console.log(`   - 4 Pengumpulan (1 Approved, 1 Rejected, 2 Pending)`);
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });