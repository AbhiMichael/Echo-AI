import psutil
import platform
import os

def get_system_info():
    cpu_percent = psutil.cpu_percent(interval=0.5)
    memory = psutil.virtual_memory()
    disk = psutil.disk_usage('/')
    battery = psutil.sensors_battery()
    
    battery_info = "N/A (Desktop or plugged in)"
    if battery:
        battery_info = f"{battery.percent}% ({'Charging' if battery.power_plugged else 'Discharging'})"
        
    # Gather top memory-consuming processes
    top_memory_processes = []
    top_cpu_processes = []
    try:
        processes = []
        for p in psutil.process_iter(['pid', 'name', 'memory_info', 'cpu_percent']):
            try:
                info = p.info
                mem_mb = round(info['memory_info'].rss / (1024 * 1024), 1) if info.get('memory_info') else 0
                processes.append({
                    "pid": info['pid'],
                    "name": info['name'] or "unknown",
                    "memory_mb": mem_mb,
                    "cpu_percent": info['cpu_percent'] or 0.0
                })
            except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess):
                continue

        # Sort top 5 by memory
        top_memory = sorted(processes, key=lambda x: x['memory_mb'], reverse=True)[:5]
        top_memory_processes = [f"{p['name']} ({p['memory_mb']} MB)" for p in top_memory]

        # Sort top 5 by cpu
        top_cpu = sorted(processes, key=lambda x: x['cpu_percent'], reverse=True)[:5]
        top_cpu_processes = [f"{p['name']} ({p['cpu_percent']}%)" for p in top_cpu if p['cpu_percent'] > 0]
    except Exception as e:
        top_memory_processes = [f"Unable to read processes: {str(e)}"]

    return {
        "status": "success",
        "os": f"{platform.system()} {platform.release()} ({platform.architecture()[0]})",
        "processor": platform.processor() or platform.machine(),
        "cpu_usage": f"{cpu_percent}%",
        "cpu_cores": psutil.cpu_count(logical=True),
        "ram_used": f"{round(memory.used / (1024**3), 2)} GB / {round(memory.total / (1024**3), 2)} GB ({memory.percent}%)",
        "disk_usage": f"{round(disk.used / (1024**3), 2)} GB / {round(disk.total / (1024**3), 2)} GB ({disk.percent}%)",
        "battery": battery_info,
        "top_memory_hogs": top_memory_processes,
        "top_cpu_processes": top_cpu_processes
    }

