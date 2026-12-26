# urevent worker

BullMQ worker for asynchronous ticket email and notification jobs. It requires `REDIS_URL` and listens to:

- `ticket.generate`
- `ticket.email`
- `notification.send`

Run it with:

```bash
npm run dev
```
