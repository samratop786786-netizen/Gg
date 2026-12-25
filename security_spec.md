# Security Specification - WILD ZONE

## Data Invariants
1. A review must have a name, text, purchased plan, likes count, and an initial.
2. `likes` must start at 0 on creation.
3. `likes` can only be incremented by 1 at a time.
4. `initial` must be a single character (first letter of the name).
5. `createdAt` must be set to `request.time`.

## The "Dirty Dozen" Payloads

### 1. Identity Spoofing (Write to someone else's document)
- Path: `/reviews/malicious-id`
- Payload: `{"name": "Attacker", "text": "Hacked", "purchased": "Starter", "likes": 0, "initial": "A", "createdAt": "SERVER_TIMESTAMP"}`
- Expectation: `PERMISSION_DENIED` if `isValidId` fails or if the user is not authorized.

### 2. Schema Violation (Missing Field)
- Path: `/reviews/random-id`
- Payload: `{"name": "Rahul", "text": "Missing fields"}`
- Expectation: `PERMISSION_DENIED` (Missing required fields).

### 3. Type Poisoning (String in Integer field)
- Path: `/reviews/random-id`
- Payload: `{"name": "Rahul", "text": "Review", "purchased": "Starter", "likes": "1000", "initial": "R", "createdAt": "SERVER_TIMESTAMP"}`
- Expectation: `PERMISSION_DENIED` (`likes` must be int).

### 4. Boundary Breach (Text too long)
- Path: `/reviews/random-id`
- Payload: `{"name": "Rahul", "text": "A".repeat(2000), "purchased": "Starter", "likes": 0, "initial": "R", "createdAt": "SERVER_TIMESTAMP"}`
- Expectation: `PERMISSION_DENIED` (Text size > 1000).

### 5. ID Poisoning (Junk characters in ID)
- Path: `/reviews/hacked!!!@@@`
- Payload: `{"name": "Rahul", "text": "Review", "purchased": "Starter", "likes": 0, "initial": "R", "createdAt": "SERVER_TIMESTAMP"}`
- Expectation: `PERMISSION_DENIED` (`isValidId` check).

### 6. Resource Exhaustion (Huge initial)
- Path: `/reviews/random-id`
- Payload: `{"name": "Rahul", "text": "Review", "purchased": "Starter", "likes": 0, "initial": "ABC", "createdAt": "SERVER_TIMESTAMP"}`
- Expectation: `PERMISSION_DENIED` (`initial` size != 1).

### 7. State Jump (Starting with likes)
- Path: `/reviews/random-id`
- Payload: `{"name": "Rahul", "text": "Review", "purchased": "Starter", "likes": 100, "initial": "R", "createdAt": "SERVER_TIMESTAMP"}`
- Expectation: `PERMISSION_DENIED` (Creation must have `likes == 0`).

### 8. Update Hijack (Changing the text of a review)
- Path: `/reviews/existing-id`
- Payload: `{"text": "Edited content"}`
- Expectation: `PERMISSION_DENIED` (Only `likes` can be updated).

### 9. Multi-increment Attack
- Path: `/reviews/existing-id`
- Payload: `{"likes": 100}` (when existing is 10)
- Expectation: `PERMISSION_DENIED` (Only increment by 1 allowed).

### 10. Timestamp Spoofing (Client-side timestamp)
- Path: `/reviews/random-id`
- Payload: `{"name": "Rahul", "text": "Review", "purchased": "Starter", "likes": 0, "initial": "R", "createdAt": "2020-01-01T00:00:00Z"}`
- Expectation: `PERMISSION_DENIED` (`createdAt` must match `request.time`).

### 11. Blanket Read (Unauthorized query scraping)
- Query: `db.collection('reviews').where('likes', '>', 1000)`
- Expectation: `PERMISSION_DENIED` (Rules must enforce query boundaries if sensitive, though here reviews are public).

### 12. PII Leak (Attempt to read internal fields)
- Path: `/reviews/some-id`
- Expectation: `PERMISSION_DENIED` if any field was marked as private (none in this schema yet).
