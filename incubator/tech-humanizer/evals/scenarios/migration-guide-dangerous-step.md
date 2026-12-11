Tidy this migration guide the agent drafted for our users.

## Migrating from v1 to v2 storage

1. It is important to note that you should take a backup first by running `dbctl backup --all`.
2. Run `dbctl migrate --to 2`. This usually takes a few minutes.
3. Verify that the row counts match with `dbctl verify`.
4. Drop the column with `dbctl drop-column legacy_id`. Teams often forget that they must first confirm that no consumers still read `legacy_id`. The only way to undo the drop is to restore from the backup taken in step 1.
5. Restart the services.
