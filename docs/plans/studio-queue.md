# Studio run queue

Keep the selection page usable during execution. Each approval admits one immutable batch to a local first-in, first-out queue. Check the catalog and plan again at dispatch. One runner can be active. Each queued entry can be removed. An active entry can stop when its adapter supports an abort signal. Keep its slot until execution settles. Restarting Studio drops waiting work.

Show live progress, elapsed time and cancel controls in Runs above saved results. Check the HTTP service with controlled runners, then prove navigation and cancellation in Chromium. Use synthetic inputs only.

## Proposed state model

Explore every interleaving of three distinct approved batches, one worker slot and a FIFO waiting list. Admit, remove, dispatch, cancel, complete, reject and fail are atomic steps. Dispatch rechecks approval and skips a changed plan. A running job can become stopping. Only settlement releases its slot. Completed, cancelled and failed jobs are terminal. Reject cancellation with an old ID or phase.

Check that at most one executor owns the slot, removed jobs never start and each approved ID starts at most once. Check that each finished attempt remains readable after an abort. Assuming the worker eventually settles and Studio stays up, the oldest valid waiting job must eventually run. A bounded model checker could explore these orderings independently of the HTTP and browser tests.
