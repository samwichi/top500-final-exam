-- Create all the tables of the E-R model.
-- The tables without foreign keys are created first.

-- Use UTF-8 for names like "Göttingen".
SET NAMES utf8mb4;

-- 1. The lists. There are two lists per year, in June and November.
CREATE TABLE top500_list (
  list_id TINYINT UNSIGNED PRIMARY KEY,
  list_year SMALLINT UNSIGNED NOT NULL,
  list_month TINYINT UNSIGNED NOT NULL,
  UNIQUE (list_year, list_month)
);

-- 2. The regions of the world.
CREATE TABLE region (
  region_id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  region_name VARCHAR(60) NOT NULL UNIQUE
);

-- 3. The continents.
CREATE TABLE continent (
  continent_id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  continent_name VARCHAR(30) NOT NULL UNIQUE
);

-- 4. The countries. Each country has one region and one continent.
CREATE TABLE country (
  country_id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  country_name VARCHAR(50) NOT NULL UNIQUE,
  region_id INT UNSIGNED NOT NULL,
  continent_id INT UNSIGNED NOT NULL,
  FOREIGN KEY (region_id) REFERENCES region (region_id),
  FOREIGN KEY (continent_id) REFERENCES continent (continent_id)
);

-- 5. The segments. The id is the code used in the original file.
CREATE TABLE segment (
  segment_id TINYINT UNSIGNED PRIMARY KEY,
  segment_name VARCHAR(20) NOT NULL UNIQUE
);

-- 6. The manufacturers.
CREATE TABLE manufacturer (
  manufacturer_id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  manufacturer_name VARCHAR(100) NOT NULL UNIQUE
);

-- 7. The computer models (column "Computer" of the file).
CREATE TABLE computer_model (
  model_id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  model_name VARCHAR(255) NOT NULL UNIQUE
);

-- 8. The sites. The country of a site never changes in the data.
CREATE TABLE site (
  site_id INT UNSIGNED PRIMARY KEY,
  country_id INT UNSIGNED NOT NULL,
  FOREIGN KEY (country_id) REFERENCES country (country_id)
);

-- 9. The name and the segment of a site in one list, because they can change.
CREATE TABLE site_listing (
  list_id TINYINT UNSIGNED NOT NULL,
  site_id INT UNSIGNED NOT NULL,
  site_name VARCHAR(150) NOT NULL,
  segment_id TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (list_id, site_id),
  FOREIGN KEY (list_id) REFERENCES top500_list (list_id),
  FOREIGN KEY (site_id) REFERENCES site (site_id),
  FOREIGN KEY (segment_id) REFERENCES segment (segment_id)
);

-- 10. The supercomputers. Their other data can change, so they are in ranking.
CREATE TABLE supercomputer (
  system_id INT UNSIGNED PRIMARY KEY
);

-- 11. The position of a supercomputer in one list, and its data at that time.
--     Rmax and Rpeak are in GFlop/s.
CREATE TABLE ranking (
  list_id TINYINT UNSIGNED NOT NULL,
  rank_no SMALLINT UNSIGNED NOT NULL,
  system_id INT UNSIGNED NOT NULL,
  site_id INT UNSIGNED NOT NULL,
  manufacturer_id INT UNSIGNED NOT NULL,
  model_id INT UNSIGNED NOT NULL,
  year_appeared SMALLINT UNSIGNED NOT NULL,
  total_cores INT UNSIGNED NOT NULL,
  rmax_gflops DECIMAL(14,1) NOT NULL,
  rpeak_gflops DECIMAL(14,1) NOT NULL,
  PRIMARY KEY (list_id, rank_no),
  UNIQUE (list_id, system_id),
  FOREIGN KEY (list_id, site_id) REFERENCES site_listing (list_id, site_id),
  FOREIGN KEY (system_id) REFERENCES supercomputer (system_id),
  FOREIGN KEY (manufacturer_id) REFERENCES manufacturer (manufacturer_id),
  FOREIGN KEY (model_id) REFERENCES computer_model (model_id)
);
