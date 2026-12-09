<script lang="ts">
  import { BOOKING_STATUSES, type BookingStatus } from '../lib/types'

  let { status }: { status: BookingStatus } = $props()
  const label = $derived(BOOKING_STATUSES.find((s) => s.value === status)?.label ?? status)
</script>

<span class="badge st-{status}">{label}</span>
