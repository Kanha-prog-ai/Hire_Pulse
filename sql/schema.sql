CREATE DATABASE IF NOT EXISTS hirepulse
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hirepulse;

-- 1. USERS
CREATE TABLE users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('STUDENT','RECRUITER','ADMIN') NOT NULL DEFAULT 'STUDENT',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role)
) ENGINE=InnoDB;

-- 2. SKILLS (master list)
CREATE TABLE skills (
  id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  UNIQUE KEY uq_skills_name (name)
) ENGINE=InnoDB;

-- 3. STUDENT PROFILES
CREATE TABLE student_profiles (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id          INT UNSIGNED NOT NULL,
  cgpa             DECIMAL(4,2) NOT NULL,
  branch           VARCHAR(60) NOT NULL,
  graduation_year  SMALLINT UNSIGNED NOT NULL,
  experience_years DECIMAL(3,1) NOT NULL DEFAULT 0,
  resume_path      VARCHAR(255) NULL,
  resume_text      MEDIUMTEXT NULL,
  resume_parsed_at TIMESTAMP NULL,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                   ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_profile_user (user_id),
  KEY idx_profile_cgpa (cgpa),
  KEY idx_profile_branch (branch),
  KEY idx_profile_grad (graduation_year),
  CONSTRAINT fk_profile_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_cgpa CHECK (cgpa BETWEEN 0 AND 10)
) ENGINE=InnoDB;

-- 4. STUDENT <-> SKILLS (many-to-many)
CREATE TABLE student_skills (
  student_id INT UNSIGNED NOT NULL,
  skill_id   INT UNSIGNED NOT NULL,
  PRIMARY KEY (student_id, skill_id),
  KEY idx_ss_skill (skill_id),
  CONSTRAINT fk_ss_student FOREIGN KEY (student_id)
    REFERENCES student_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_ss_skill FOREIGN KEY (skill_id)
    REFERENCES skills(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. JOBS
CREATE TABLE jobs (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  recruiter_id      INT UNSIGNED NOT NULL,
  title             VARCHAR(150) NOT NULL,
  company           VARCHAR(120) NOT NULL,
  description       TEXT NOT NULL,
  location          VARCHAR(80) NOT NULL DEFAULT 'Remote',
  job_type          ENUM('FULL_TIME','INTERNSHIP','CONTRACT') NOT NULL DEFAULT 'FULL_TIME',
  min_cgpa          DECIMAL(4,2) NOT NULL DEFAULT 0,
  min_experience    DECIMAL(3,1) NOT NULL DEFAULT 0,
  status            ENUM('OPEN','CLOSED') NOT NULL DEFAULT 'OPEN',
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_jobs_recruiter (recruiter_id),
  KEY idx_jobs_status (status),
  FULLTEXT KEY ft_jobs_text (title, description),
  CONSTRAINT fk_jobs_recruiter FOREIGN KEY (recruiter_id)
    REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. JOB <-> SKILLS (required vs nice-to-have)
CREATE TABLE job_skills (
  job_id      INT UNSIGNED NOT NULL,
  skill_id    INT UNSIGNED NOT NULL,
  is_required TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (job_id, skill_id),
  KEY idx_js_skill (skill_id),
  CONSTRAINT fk_js_job FOREIGN KEY (job_id)
    REFERENCES jobs(id) ON DELETE CASCADE,
  CONSTRAINT fk_js_skill FOREIGN KEY (skill_id)
    REFERENCES skills(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. APPLICATIONS
-- Valid transitions are enforced in services/statusMachine.js:
-- APPLIED -> SHORTLISTED -> INTERVIEW -> OFFERED | REJECTED
CREATE TABLE applications (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  job_id         INT UNSIGNED NOT NULL,
  student_id     INT UNSIGNED NOT NULL,
  status         ENUM('APPLIED','SHORTLISTED','INTERVIEW','OFFERED','REJECTED')
                 NOT NULL DEFAULT 'APPLIED',
  match_score    DECIMAL(5,2) NOT NULL DEFAULT 0,
  matched_skills JSON NULL,
  missing_skills JSON NULL,
  applied_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                 ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_app_job_student (job_id, student_id),
  KEY idx_app_job_status (job_id, status),
  KEY idx_app_job_score (job_id, match_score),
  KEY idx_app_student (student_id),
  CONSTRAINT fk_app_job FOREIGN KEY (job_id)
    REFERENCES jobs(id) ON DELETE CASCADE,
  CONSTRAINT fk_app_student FOREIGN KEY (student_id)
    REFERENCES student_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. STATUS HISTORY (audit trail, feeds the funnel analytics)
CREATE TABLE application_status_history (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  application_id INT UNSIGNED NOT NULL,
  from_status    VARCHAR(20) NULL,
  to_status      VARCHAR(20) NOT NULL,
  changed_by     INT UNSIGNED NOT NULL,
  changed_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_hist_app (application_id),
  KEY idx_hist_changed (changed_at),
  CONSTRAINT fk_hist_app FOREIGN KEY (application_id)
    REFERENCES applications(id) ON DELETE CASCADE,
  CONSTRAINT fk_hist_user FOREIGN KEY (changed_by)
    REFERENCES users(id)
) ENGINE=InnoDB;