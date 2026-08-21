# Mandatory Test Plan

Automated tests should cover:
1. Reservation cannot exceed available inventory.
2. Transfer cannot exceed source available inventory.
3. Destination inventory changes only after receipt.
4. A received transfer cannot be received again.
5. Restricted role cannot perform protected operation.

The project scaffold includes the API and database transaction points needed for these tests.
