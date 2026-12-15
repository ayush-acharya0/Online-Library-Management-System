-- Create an isolated database used by the automated test suite.
SELECT 'CREATE DATABASE library_test'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'library_test')\gexec
