import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseWeather,precipitation,skySample} from './weather.ts';
import SunCalc from 'suncalc';
const now=Date.now(),current={time:Math.floor(now/1000),weather_code:3,cloud_cover:90,wind_speed_10m:18,wind_direction_10m:180,rain:0,showers:0,snowfall:0};
test('weather accepts fresh complete data and rejects stale/missing/invalid observations',()=>{
 const weather=parseWeather({current},now);assert.equal(weather.wind,5);assert.equal(weather.cloud,.9);assert.equal(precipitation(weather),'none');
 for(const c of [{...current,time:now/1000-7200},{...current,cloud_cover:null},{...current,rain:-1},{...current,time:now/1000+7200}])assert.equal(parseWeather({current:c},now),null);
 assert.equal(parseWeather({},now),null);
});
test('rain, showers, freezing rain, snow and offline mode choose correct effects',()=>{
 for(const code of [51,61,66,80,95])assert.equal(precipitation({...parseWeather({current},now),code}),'rain');
 for(const code of [71,75,77,85,86])assert.equal(precipitation({...parseWeather({current},now),code}),'snow');
 assert.equal(precipitation(null),'none');
});
test('Seoul daylight follows the actual instant, independent of browser timezone',()=>{
 const noon=SunCalc.getPosition(new Date('2026-12-07T03:00:00Z'),37.5665,126.978),night=SunCalc.getPosition(new Date('2026-12-07T15:00:00Z'),37.5665,126.978);
 assert.ok(noon.altitude>0);assert.ok(night.altitude<-.12);assert.ok(Number.isFinite(SunCalc.getMoonPosition(new Date('2026-12-07T15:00:00Z'),37.5665,126.978).altitude));
});
test('Seoul preview dates cross UTC midnight without inventing live observations',()=>{
 const now=Date.parse('2026-12-31T15:30:00Z');
 assert.equal(skySample('live',now,null).weather,null);
 assert.equal(skySample('clear',now,null).time,Date.parse('2027-01-01T03:00:00Z'));
 assert.equal(skySample('night',now,null).time,Date.parse('2027-01-01T13:00:00Z'));
 assert.equal(parseWeather({current:{...current,time:now/1000,temperature_2m:-4.3}},now).temperature,-4.3);
});

