#!/bin/bash

# Получаем список всех видео с длительностью 60 или 45 (старые)
VIDEOS=$(docker exec smotrub_db psql -U admin -d smotrub -t -c "SELECT id, file_path FROM videos WHERE duration IN (60, 45);")

if [ -z "$VIDEOS" ]; then
    echo "Нет видео для пересчёта"
    exit 0
fi

echo "Начинаем пересчёт длительности для старых видео..."

# Включаем отладку
set -x

echo "$VIDEOS" | while IFS='|' read -r VIDEO_ID FILE_PATH; do
    # Убираем пробелы
    VIDEO_ID=$(echo "$VIDEO_ID" | xargs)
    FILE_PATH=$(echo "$FILE_PATH" | xargs)
    
    if [ -z "$VIDEO_ID" ] || [ -z "$FILE_PATH" ]; then
        continue
    fi
    
    # Извлекаем имя файла из пути (всё после последнего /)
    FILENAME=$(basename "$FILE_PATH")
    
    # Полный путь в контейнере
    FULL_PATH="/app/storage/videos/$FILENAME"
    
    echo "Проверяю: VIDEO_ID=$VIDEO_ID, FILE_PATH=$FILE_PATH, FILENAME=$FILENAME, FULL_PATH=$FULL_PATH"
    
    # Проверяем, существует ли файл
    if ! docker exec smotrub_backend test -f "$FULL_PATH"; then
        echo "⚠️ Файл не найден: $FULL_PATH"
        continue
    fi
    
    # Получаем реальную длительность через ffprobe
    DURATION=$(docker exec smotrub_backend ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$FULL_PATH" 2>/dev/null)
    
    if [ -n "$DURATION" ] && [ "$DURATION" != "0" ] && [ "$DURATION" != "0.000000" ]; then
        # Округляем до целого
        DURATION_INT=$(printf "%.0f" "$DURATION")
        echo "✅ Видео ID $VIDEO_ID: старая длительность=60, новая=$DURATION_INT"
        
        # Обновляем в БД
        docker exec smotrub_db psql -U admin -d smotrub -c "UPDATE videos SET duration = $DURATION_INT WHERE id = $VIDEO_ID;"
    else
        echo "⚠️ Не удалось получить длительность для видео ID $VIDEO_ID (duration: '$DURATION')"
    fi
done

set +x
echo "✅ Пересчёт завершён!"
