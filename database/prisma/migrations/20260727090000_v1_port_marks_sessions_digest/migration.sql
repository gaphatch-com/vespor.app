-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('SCHEDULED', 'HELD', 'CANCELLED');

-- CreateEnum
CREATE TYPE "AssessmentType" AS ENUM ('ASSIGNMENT', 'QUIZ', 'TEST', 'MIDTERM', 'FINAL_EXAM', 'LAB', 'PROJECT', 'PRESENTATION');

-- CreateEnum
CREATE TYPE "AssessmentCategory" AS ENUM ('INTERNAL', 'EXTERNAL');

-- CreateEnum
CREATE TYPE "ScaleKind" AS ENUM ('POINTS', 'GPA', 'PERCENTAGE', 'CLASSIFICATION');

-- AlterEnum
ALTER TYPE "AttendanceStatus" ADD VALUE 'EXCUSED';

-- AlterTable
ALTER TABLE "attendance_records" ADD COLUMN     "end_time" TEXT,
ADD COLUMN     "marked_at" TIMESTAMP(3),
ADD COLUMN     "session_status" "SessionStatus" NOT NULL DEFAULT 'HELD',
ADD COLUMN     "slot_id" TEXT,
ADD COLUMN     "start_time" TEXT,
ALTER COLUMN "status" DROP NOT NULL;

-- AlterTable
ALTER TABLE "class_slots" ADD COLUMN     "effective_from" DATE,
ADD COLUMN     "effective_to" DATE;

-- AlterTable
ALTER TABLE "student_profiles" ADD COLUMN     "country" TEXT,
ADD COLUMN     "grade_scale_id" TEXT,
ADD COLUMN     "min_attendance_pct" DOUBLE PRECISION DEFAULT 75,
ADD COLUMN     "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
ADD COLUMN     "week_start_day" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "subjects" ADD COLUMN     "external_max_marks" INTEGER,
ADD COLUMN     "internal_max_marks" INTEGER,
ADD COLUMN     "manual_attended_adjust" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "manual_total_adjust" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "min_attendance_pct" DOUBLE PRECISION,
ADD COLUMN     "semester_id" TEXT;

-- CreateTable
CREATE TABLE "semesters" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "label_type" TEXT NOT NULL DEFAULT 'semester',
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "semesters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grade_scales" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "key" TEXT,
    "name" TEXT NOT NULL,
    "kind" "ScaleKind" NOT NULL,
    "max_value" DECIMAL(5,2) NOT NULL,
    "region_hint" TEXT,
    "inverted" BOOLEAN NOT NULL DEFAULT false,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "grade_scales_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grade_scale_entries" (
    "id" TEXT NOT NULL,
    "scale_id" TEXT NOT NULL,
    "letter" TEXT NOT NULL,
    "value" DECIMAL(5,2) NOT NULL,
    "min_percent" DECIMAL(5,2),
    "max_percent" DECIMAL(5,2),
    "is_failing" BOOLEAN NOT NULL DEFAULT false,
    "sort" INTEGER NOT NULL,

    CONSTRAINT "grade_scale_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessments" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "type" "AssessmentType" NOT NULL,
    "category" "AssessmentCategory" NOT NULL DEFAULT 'INTERNAL',
    "title" TEXT NOT NULL,
    "scheduled_at" TIMESTAMP(3),
    "due_at" TIMESTAMP(3),
    "max_marks" DECIMAL(8,2) NOT NULL,
    "marks_obtained" DECIMAL(8,2),
    "weight_pct" DECIMAL(5,2),
    "syllabus" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subject_results" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "semester_id" TEXT,
    "scale_id" TEXT,
    "grade_letter" TEXT,
    "grade_value" DECIMAL(5,2),
    "percentage" DECIMAL(5,2),
    "credits_snapshot" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "counts_toward_gpa" BOOLEAN NOT NULL DEFAULT true,
    "is_final" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subject_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_prefs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "digest_enabled" BOOLEAN NOT NULL DEFAULT true,
    "digest_time" TEXT NOT NULL DEFAULT '07:00',
    "email_enabled" BOOLEAN NOT NULL DEFAULT false,
    "push_enabled" BOOLEAN NOT NULL DEFAULT true,
    "attendance_alerts" BOOLEAN NOT NULL DEFAULT true,
    "task_reminders" BOOLEAN NOT NULL DEFAULT true,
    "reminder_lead_minutes" INTEGER NOT NULL DEFAULT 60,
    "last_sent_on" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notification_prefs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "push_tokens" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "push_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "semesters_user_id_idx" ON "semesters"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "grade_scales_key_key" ON "grade_scales"("key");

-- CreateIndex
CREATE INDEX "grade_scales_user_id_idx" ON "grade_scales"("user_id");

-- CreateIndex
CREATE INDEX "grade_scale_entries_scale_id_sort_idx" ON "grade_scale_entries"("scale_id", "sort");

-- CreateIndex
CREATE UNIQUE INDEX "grade_scale_entries_scale_id_letter_key" ON "grade_scale_entries"("scale_id", "letter");

-- CreateIndex
CREATE INDEX "assessments_user_id_idx" ON "assessments"("user_id");

-- CreateIndex
CREATE INDEX "assessments_subject_id_idx" ON "assessments"("subject_id");

-- CreateIndex
CREATE INDEX "assessments_user_id_subject_id_category_idx" ON "assessments"("user_id", "subject_id", "category");

-- CreateIndex
CREATE UNIQUE INDEX "subject_results_subject_id_key" ON "subject_results"("subject_id");

-- CreateIndex
CREATE INDEX "subject_results_user_id_idx" ON "subject_results"("user_id");

-- CreateIndex
CREATE INDEX "subject_results_semester_id_idx" ON "subject_results"("semester_id");

-- CreateIndex
CREATE UNIQUE INDEX "notification_prefs_user_id_key" ON "notification_prefs"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "push_tokens_token_key" ON "push_tokens"("token");

-- CreateIndex
CREATE INDEX "push_tokens_user_id_idx" ON "push_tokens"("user_id");

-- CreateIndex
CREATE INDEX "attendance_records_user_id_status_idx" ON "attendance_records"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_records_user_id_slot_id_date_key" ON "attendance_records"("user_id", "slot_id", "date");

-- CreateIndex
CREATE INDEX "student_profiles_grade_scale_id_idx" ON "student_profiles"("grade_scale_id");

-- CreateIndex
CREATE INDEX "subjects_semester_id_idx" ON "subjects"("semester_id");

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_grade_scale_id_fkey" FOREIGN KEY ("grade_scale_id") REFERENCES "grade_scales"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_semester_id_fkey" FOREIGN KEY ("semester_id") REFERENCES "semesters"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_slot_id_fkey" FOREIGN KEY ("slot_id") REFERENCES "class_slots"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "semesters" ADD CONSTRAINT "semesters_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grade_scales" ADD CONSTRAINT "grade_scales_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grade_scale_entries" ADD CONSTRAINT "grade_scale_entries_scale_id_fkey" FOREIGN KEY ("scale_id") REFERENCES "grade_scales"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subject_results" ADD CONSTRAINT "subject_results_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subject_results" ADD CONSTRAINT "subject_results_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subject_results" ADD CONSTRAINT "subject_results_semester_id_fkey" FOREIGN KEY ("semester_id") REFERENCES "semesters"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subject_results" ADD CONSTRAINT "subject_results_scale_id_fkey" FOREIGN KEY ("scale_id") REFERENCES "grade_scales"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_prefs" ADD CONSTRAINT "notification_prefs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "push_tokens" ADD CONSTRAINT "push_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

