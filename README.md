# TOP500 Supercomputers: Software Engineering Final Exam 2026



Author: Samuel Arzamendia (samwichi)



This is a web application to explore the TOP500 lists, the ranking of the 500 fastest supercomputers in the world. The user can compare segments, regions and countries, and search supercomputers by their rank.



The data come from the file given by the professor. It has 18 lists, from June 2018 to November 2026, with 500 supercomputers in each list (9000 rows).



The application uses HTML, CSS and HTMX for the pages, Express for the server and MySQL for the database.

## How to run it

You need Docker. Write these commands in the terminal:

```
git clone https://github.com/samwichi/top500-final-exam.git
cd top500-final-exam
docker compose up
```

Wait until you see "Web server listening on port 80" and open <http://localhost:8080>. The first time is slower, because Docker downloads the images and loads the data.

If port 8080 is already in use, create a file `.env` with the line `WEB_PORT=8090` and open <http://localhost:8090>.

To delete the database and load the data again, use `docker compose down -v` and then `docker compose up`.

## Pages

| Page | What it does |
| --- | --- |
| Sum of Rmax | Requirement 1: ordered sum of Rmax in different segments and lists |
| Segments | Requirement 2: number of supercomputers in each segment of a list |
| Regions | Requirement 3: countries of a region |
| Cores | Requirement 4: total cores of each segment in a country and a list |
| Rank search | Requirement 5: supercomputers of a list with a rank in a range |
| History | Extra: data of one supercomputer in all the lists |
| Countries | Extra: countries of a list, ordered by supercomputers or by Rmax |

## Database design

### E-R model

```mermaid
erDiagram
    region ||--|{ country : "contains"
    continent ||--|{ country : "contains"
    country ||--|{ site : "has"
    top500_list ||--|{ site_listing : "registers"
    site ||--|{ site_listing : "is registered in"
    segment ||--|{ site_listing : "classifies"
    site_listing ||--|{ ranking : "owns"
    supercomputer ||--|{ ranking : "appears in"
    manufacturer ||--|{ ranking : "builds"
    computer_model ||--|{ ranking : "describes"

    region {
        int region_id PK
        varchar region_name UK
    }
    continent {
        int continent_id PK
        varchar continent_name UK
    }
    country {
        int country_id PK
        varchar country_name UK
        int region_id FK
        int continent_id FK
    }
    segment {
        tinyint segment_id PK
        varchar segment_name UK
    }
    top500_list {
        tinyint list_id PK
        smallint list_year "unique together with list_month"
        tinyint list_month
    }
    site {
        int site_id PK
        int country_id FK
    }
    site_listing {
        tinyint list_id PK, FK
        int site_id PK, FK
        varchar site_name
        tinyint segment_id FK
    }
    supercomputer {
        int system_id PK
    }
    manufacturer {
        int manufacturer_id PK
        varchar manufacturer_name UK
    }
    computer_model {
        int model_id PK
        varchar model_name UK
    }
    ranking {
        tinyint list_id PK, FK "FK to site_listing together with site_id"
        smallint rank_no PK
        int system_id FK "unique together with list_id"
        int site_id FK
        int manufacturer_id FK
        int model_id FK
        smallint year_appeared
        int total_cores
        decimal rmax_gflops
        decimal rpeak_gflops
    }
```

All the relationships are one to many. There are no many to many relationships.

### Normalization

The original file is one big table, and the same data is repeated many times. For example, the name of a country is written in every row. I divided the data into 11 tables, so each data is stored in the table where it belongs.

**1NF:** Every column has only one value and every table has a primary key. I keep the manufacturer as one text, for example "IBM / NVIDIA / Mellanox", because this is how it is written in the original file.

**2NF:** In the tables with two columns in the key, the other columns need the complete key. For example, the key of `site_listing` is the list and the site. The country is not in this table, because it depends only on the site. For this reason, the country is in the table `site`.

**3NF:** The columns depend only on the key and not on other columns. In the data, all the supercomputers of the same site in the same list have the same segment. This means that the segment depends on the site and the list, so I put it in `site_listing` and not in `ranking`.

The table `supercomputer` has only one column. When a supercomputer is upgraded, its cores, its Rmax and even its name can change. These data are different in each list, so they are in `ranking`.
## Problems in the data

I found these problems in the original file and I fixed them with SQL:

- **Segment:** In 2018 and 2019 it is a number, and in the other years it is a name. I compared the supercomputers that are in the old and the new lists to know the name of each number.
- **Countries:** South Korea and Czechia have two different names.
- **Region of Taiwan:** All the regions end with "(UN SDG)", but the region of Taiwan does not.
- **Manufacturer:** "DELL EMC" and "Dell EMC" are the same.
- **Computer and Site:** Some names have extra spaces and invisible characters.
- **Rmax and Rpeak:** The title of the column says TFlop/s, but the values are in GFlop/s. For example, the first supercomputer of June 2018 had 122.3 PFlop/s, and the file has 122300000.0. I did not change the numbers, but I use the correct unit.

## SQL statements

### Create the tables

This is the file [db/01_schema.sql](db/01_schema.sql).

```sql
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
```

### ETL

This is the file [db/02_etl.sql](db/02_etl.sql).

```sql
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
```
