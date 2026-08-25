const axios = require('axios');

const BASE_URL = 'http://127.0.0.1:3001/api/parking';
const TEST_VEHICLE_TYPE = 'CAR';
const CONCURRENT_REQUESTS = 10;

async function getAvailableCarCount() {
  const res = await axios.get(`${BASE_URL}/availability`);
  return res.data.availability[TEST_VEHICLE_TYPE].available;
}

async function parkVehicle(vehicleNumber, vehicleType) {
  return axios.post(`${BASE_URL}/entry`, { vehicleNumber, vehicleType });
}

async function exitVehicle(ticketNumber) {
  return axios.post(`${BASE_URL}/exit`, {
    identifier: ticketNumber,
    identifierType: 'TICKET'
  });
}

async function cleanup() {
  try {
    const res = await axios.get(`${BASE_URL}/availability`);
    // If slots are occupied, let's free them via active tickets / records if available
    const auditRes = await axios.get(`${BASE_URL}/audit-logs?limit=50`).catch(() => null);
    if (auditRes && auditRes.data && auditRes.data.logs) {
      for (const log of auditRes.data.logs) {
        if (log.ticketId) {
          await exitVehicle(log.ticketId).catch(() => {});
          await new Promise(r => setTimeout(r, 30));
        }
      }
    }
  } catch (err) {
    // Ignore cleanup errors
  }
}

async function runTest() {
  console.log('============================================================');
  console.log('PARKING LOT CONCURRENCY TEST');
  console.log(`Testing ${CONCURRENT_REQUESTS} simultaneous requests for 1 remaining ${TEST_VEHICLE_TYPE} slot`);
  console.log('============================================================\n');

  console.log('Cleaning up existing tickets...');
  await cleanup();

  const currentSlots = await getAvailableCarCount();
  console.log(`Available ${TEST_VEHICLE_TYPE} slots before setup: ${currentSlots}`);

  const slotsToFill = Math.max(0, currentSlots - 1);
  console.log(`Filling ${slotsToFill} slots sequentially to leave exactly 1 remaining...`);

  const setupTickets = [];
  for (let i = 0; i < slotsToFill; i++) {
    const vehicleNumber = `SET-C${i + 1}`;
    try {
      const res = await parkVehicle(vehicleNumber, TEST_VEHICLE_TYPE);
      if (res.data.ticket) {
        setupTickets.push(res.data.ticket.ticketNumber);
      }
      console.log(`✓ Filled slot ${i + 1}/${slotsToFill} with ${vehicleNumber}`);
    } catch (err) {
      console.error(`✗ Failed filling slot ${i + 1}:`, err.response ? err.response.data : err.message);
    }
    await new Promise(r => setTimeout(r, 60));
  }

  const availabilityReady = await getAvailableCarCount();
  console.log(`\nAvailable ${TEST_VEHICLE_TYPE} slots before concurrent race: ${availabilityReady}`);

  console.log(`Firing ${CONCURRENT_REQUESTS} concurrent entry requests...`);
  const promises = Array.from({ length: CONCURRENT_REQUESTS }, (_, i) => {
    const vehicleNumber = `CONC-C${i + 1}`;
    return parkVehicle(vehicleNumber, TEST_VEHICLE_TYPE)
      .then(res => ({ status: res.status, data: res.data }))
      .catch(err => ({
        status: err.response ? err.response.status : 500,
        data: err.response ? err.response.data : { message: err.message }
      }));
  });

  const results = await Promise.all(promises);

  let successCount = 0;
  let rejectedCount = 0;
  let errorCount = 0;
  const raceTickets = [];

  results.forEach((r, idx) => {
    if (r.status === 201) {
      successCount++;
      if (r.data.ticket) raceTickets.push(r.data.ticket.ticketNumber);
      console.log(`Request #${idx + 1}: SUCCESS (201) -> Allocated slot`);
    } else if (r.status === 409) {
      rejectedCount++;
      console.log(`Request #${idx + 1}: REJECTED (409) -> ${r.data.message || 'Parking Full'}`);
    } else {
      errorCount++;
      console.log(`Request #${idx + 1}: FAILED (${r.status}) ->`, r.data);
    }
  });

  console.log('\n============================================================');
  console.log('TEST RESULTS');
  console.log('============================================================');
  console.log(`Successful Allocations: ${successCount} (Target: 1)`);
  console.log(`Rejected Requests:      ${rejectedCount} (Target: 9)`);
  if (errorCount > 0) {
    console.log(`Unexpected Errors:      ${errorCount}`);
  }

  if (successCount === 1 && rejectedCount === 9) {
    console.log('\n>>> CONCURRENCY TEST PASSED: Row-level locking prevented race condition! <<<');
  } else {
    console.log('\n>>> CONCURRENCY TEST FAILED <<<');
  }

  // Final cleanup of test tickets
  console.log('\nCleaning up created test tickets...');
  for (const tkt of [...setupTickets, ...raceTickets]) {
    await exitVehicle(tkt).catch(() => {});
  }
  console.log('Done.');
}

runTest().catch(console.error);