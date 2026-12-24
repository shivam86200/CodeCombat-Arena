import https from 'https';

function checkTime() {
  const localTime = Date.now();
  
  https.get('https://worldtimeapi.org/api/timezone/Etc/UTC', (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      try {
        const json = JSON.parse(data);
        const networkTime = new Date(json.utc_datetime).getTime();
        const diffSeconds = Math.abs(networkTime - localTime) / 1000;
        
        console.log('--- CLOCK ANALYSIS ---');
        console.log('Local Time (ms):  ', localTime, '=>', new Date(localTime).toISOString());
        console.log('Network Time (ms):', networkTime, '=>', new Date(networkTime).toISOString());
        console.log('Difference (seconds):', diffSeconds);
        if (diffSeconds > 120) {
          console.log('\n⚠️ WARNING: Your system clock is out of sync by ' + diffSeconds + ' seconds!');
          console.log('This WILL cause Firebase ID tokens to fail verification with "Invalid Firebase token" or "Token is not yet active" / "Token has expired".');
          console.log('Please sync your Windows system clock in Settings -> Time & Language -> Date & time -> Sync now.');
        } else {
          console.log('\n✅ Clock is in sync (within 2 minutes difference).');
        }
      } catch (err) {
        console.error('Error parsing worldtimeapi response:', err.message);
        fallbackCheck(localTime);
      }
    });
  }).on('error', (err) => {
    console.error('Error fetching from worldtimeapi:', err.message);
    fallbackCheck(localTime);
  });
}

function fallbackCheck(localTime) {
  // Fallback to google.com headers
  https.get('https://www.google.com', (res) => {
    const dateStr = res.headers.date;
    if (dateStr) {
      const networkTime = new Date(dateStr).getTime();
      const diffSeconds = Math.abs(networkTime - localTime) / 1000;
      console.log('--- FALLBACK CLOCK ANALYSIS (Google Headers) ---');
      console.log('Local Time:  ', new Date(localTime).toISOString());
      console.log('Google Time: ', new Date(networkTime).toISOString());
      console.log('Difference (seconds):', diffSeconds);
      if (diffSeconds > 120) {
        console.log('\n⚠️ WARNING: Your system clock is out of sync by ' + diffSeconds + ' seconds!');
      } else {
        console.log('\n✅ Clock is in sync.');
      }
    } else {
      console.log('Could not get date from headers.');
    }
  });
}

checkTime();
