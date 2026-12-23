# TOP500 Supercomputers: Software Engineering Final Exam 2026



Author: Samuel Arzamendia (samwichi)



This is a web application to explore the TOP500 lists, the ranking of the 500 fastest supercomputers in the world. The user can compare segments, regions and countries, and search supercomputers by their rank.



The data come from the file given by the professor. It has 18 lists, from June 2018 to November 2026, with 500 supercomputers in each list (9000 rows).



The application uses HTML, CSS and HTMX for the pages, Express for the server and MySQL for the database.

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
