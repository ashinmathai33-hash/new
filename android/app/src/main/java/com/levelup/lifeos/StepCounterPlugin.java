package com.levelup.lifeos;

import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "StepCounter")
public class StepCounterPlugin extends Plugin implements SensorEventListener {

    private SensorManager sensorManager;
    private Sensor stepSensor;
    private int lastTotalSteps = -1;

    @PluginMethod
    public void isAvailable(PluginCall call) {
        SensorManager sm = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        boolean available = sm != null && (
            sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) != null ||
            sm.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR) != null
        );
        JSObject ret = new JSObject();
        ret.put("available", available);
        call.resolve(ret);
    }

    @PluginMethod
    public void start(PluginCall call) {
        sensorManager = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        if (sensorManager == null) {
            JSObject ret = new JSObject();
            ret.put("started", false);
            call.resolve(ret);
            return;
        }
        stepSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        if (stepSensor == null) {
            stepSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR);
        }
        if (stepSensor == null) {
            JSObject ret = new JSObject();
            ret.put("started", false);
            call.resolve(ret);
            return;
        }
        lastTotalSteps = -1;
        boolean ok = sensorManager.registerListener(this, stepSensor, SensorManager.SENSOR_DELAY_UI);
        JSObject ret = new JSObject();
        ret.put("started", ok);
        call.resolve(ret);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        if (sensorManager != null) {
            sensorManager.unregisterListener(this);
        }
        call.resolve();
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event == null || event.values == null || event.values.length == 0) return;
        int value = Math.round(event.values[0]);
        int delta = 0;

        if (event.sensor.getType() == Sensor.TYPE_STEP_DETECTOR) {
            delta = Math.max(1, value);
        } else {
            if (lastTotalSteps >= 0 && value > lastTotalSteps) {
                delta = value - lastTotalSteps;
            }
            lastTotalSteps = value;
        }

        if (delta > 0) {
            JSObject payload = new JSObject();
            payload.put("deltaSteps", delta);
            payload.put("totalSteps", value);
            notifyListeners("stepCount", payload);
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {}
}
