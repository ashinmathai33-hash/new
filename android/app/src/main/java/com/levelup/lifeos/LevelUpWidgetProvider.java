package com.levelup.lifeos;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

public class LevelUpWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int widgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_levelup);

            Intent todayIntent = new Intent(context, MainActivity.class);
            todayIntent.putExtra("levelup_route", "/today");
            PendingIntent todayPi = PendingIntent.getActivity(
                context, 201, todayIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.widget_root, todayPi);

            Intent waterIntent = new Intent(context, MainActivity.class);
            waterIntent.putExtra("levelup_route", "/health/water");
            PendingIntent waterPi = PendingIntent.getActivity(
                context, 202, waterIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.widget_btn_water, waterPi);

            appWidgetManager.updateAppWidget(widgetId, views);
        }
    }
}
