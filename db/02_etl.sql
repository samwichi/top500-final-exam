-- ETL: copy the data of data.tsv into the tables.

-- Use UTF-8 for names like "Göttingen".
SET NAMES utf8mb4;

-- ===== EXTRACT =====

-- 1. Create a temporary table with the same 17 columns of the file.
CREATE TABLE original (
  list_id TINYINT UNSIGNED,
  list_year SMALLINT UNSIGNED,
  list_month TINYINT UNSIGNED,
  rank_no SMALLINT UNSIGNED,
  system_id INT UNSIGNED,
  manufacturer VARCHAR(100),
  computer VARCHAR(255),
  rmax DECIMAL(14,1),
  rpeak DECIMAL(14,1),
  country VARCHAR(50),
  year_appeared SMALLINT UNSIGNED,
  total_cores INT UNSIGNED,
  segment VARCHAR(20),
  site_id INT UNSIGNED,
  site VARCHAR(150),
  region VARCHAR(60),
  continent VARCHAR(30)
);

-- 2. Read the file. The columns are separated by tabs and the first line has the titles, so it is ignored.
LOAD DATA INFILE '/var/lib/mysql-files/data.tsv'
INTO TABLE original
CHARACTER SET utf8mb4
FIELDS TERMINATED BY '\t' ESCAPED BY ''
LINES TERMINATED BY '\n'
IGNORE 1 ROWS;

-- ===== TRANSFORM =====

-- 3. In 2018 and 2019 the segment is a number. Change the numbers to names, like in the other years.
-- The number 1 is Academic.
UPDATE original SET segment = 'Academic' WHERE segment = '1';
-- The number 3 is Government.
UPDATE original SET segment = 'Government' WHERE segment = '3';
-- The number 4 is Industry.
UPDATE original SET segment = 'Industry' WHERE segment = '4';
-- The number 5 is Others.
UPDATE original SET segment = 'Others' WHERE segment = '5';
-- The number 6 is Research.
UPDATE original SET segment = 'Research' WHERE segment = '6';
-- The number 7 is Vendor.
UPDATE original SET segment = 'Vendor' WHERE segment = '7';

-- 4. South Korea has two names in the file. Use only one.
UPDATE original SET country = 'South Korea' WHERE country = 'Korea, South';

-- 5. Czechia also has two names. Use only one.
UPDATE original SET country = 'Czechia' WHERE country = 'Czech Republic';

-- 6. Remove " (UN SDG)" from the regions. Only Taiwan does not have it, and it would be a different region.
UPDATE original SET region = REPLACE(region, ' (UN SDG)', '');

-- 7. "DELL EMC" and "Dell EMC" are the same manufacturer. Use only one.
UPDATE original SET manufacturer = 'Dell EMC' WHERE manufacturer = 'DELL EMC';

-- 8. Remove two invisible characters from the names of the computers and the sites.
UPDATE original
SET computer = REPLACE(REPLACE(computer, CONVERT(0xE2808B USING utf8mb4), ''), CONVERT(0xC2AD USING utf8mb4), ''),
    site = REPLACE(REPLACE(site, CONVERT(0xE2808B USING utf8mb4), ''), CONVERT(0xC2AD USING utf8mb4), '');

-- 9. Remove the extra spaces from the names of the computers and the sites.
UPDATE original
SET computer = TRIM(REGEXP_REPLACE(computer, ' +', ' ')),
    site = TRIM(REGEXP_REPLACE(site, ' +', ' '));

-- ===== LOAD =====

-- 10. Load the lists.
INSERT INTO top500_list (list_id, list_year, list_month)
SELECT DISTINCT list_id, list_year, list_month FROM original;

-- 11. Load the regions.
INSERT INTO region (region_name)
SELECT DISTINCT region FROM original ORDER BY region;

-- 12. Load the continents.
INSERT INTO continent (continent_name)
SELECT DISTINCT continent FROM original ORDER BY continent;

-- 13. Load the countries with the id of the region and the id of the continent.
INSERT INTO country (country_name, region_id, continent_id)
SELECT DISTINCT original.country, region.region_id, continent.continent_id
FROM original
JOIN region ON region.region_name = original.region
JOIN continent ON continent.continent_name = original.continent
ORDER BY original.country;

-- 14. Load the segments with the numbers used in the file.
INSERT INTO segment (segment_id, segment_name)
VALUES (1, 'Academic'), (3, 'Government'), (4, 'Industry'), (5, 'Others'), (6, 'Research'), (7, 'Vendor');

-- 15. Load the manufacturers.
INSERT INTO manufacturer (manufacturer_name)
SELECT DISTINCT manufacturer FROM original ORDER BY manufacturer;

-- 16. Load the computer models.
INSERT INTO computer_model (model_name)
SELECT DISTINCT computer FROM original ORDER BY computer;

-- 17. Load the sites with the id of the country.
INSERT INTO site (site_id, country_id)
SELECT DISTINCT original.site_id, country.country_id
FROM original
JOIN country ON country.country_name = original.country;

-- 18. Load the name and the segment of each site in each list.
INSERT INTO site_listing (list_id, site_id, site_name, segment_id)
SELECT DISTINCT original.list_id, original.site_id, original.site, segment.segment_id
FROM original
JOIN segment ON segment.segment_name = original.segment;

-- 19. Load the supercomputers.
INSERT INTO supercomputer (system_id)
SELECT DISTINCT system_id FROM original;

-- 20. Load the ranking. The names of the manufacturer and the model are changed to ids.
INSERT INTO ranking (list_id, rank_no, system_id, site_id, manufacturer_id, model_id,
                     year_appeared, total_cores, rmax_gflops, rpeak_gflops)
SELECT original.list_id, original.rank_no, original.system_id, original.site_id,
       manufacturer.manufacturer_id, computer_model.model_id,
       original.year_appeared, original.total_cores, original.rmax, original.rpeak
FROM original
JOIN manufacturer ON manufacturer.manufacturer_name = original.manufacturer
JOIN computer_model ON computer_model.model_name = original.computer;

-- ===== CHECK =====

-- 21. Compare the number of rows. Both numbers must be 9000.
SELECT (SELECT COUNT(*) FROM original) AS rows_in_file,
       (SELECT COUNT(*) FROM ranking) AS rows_loaded;

-- 22. Delete the temporary table, because it is not part of the E-R model.
DROP TABLE original;
