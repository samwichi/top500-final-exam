FROM mysql:8.4
# MySQL can only read files from this folder
COPY data/data.tsv /var/lib/mysql-files/
# MySQL runs these scripts the first time it starts
COPY db/01_schema.sql db/02_etl.sql /docker-entrypoint-initdb.d/