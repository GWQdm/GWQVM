/* GWQVM 防护盾（gwq-guard）—— GWQ 工作室
 * 虚拟机逃逸实时监控：盯住 QEMU 进程，一旦出现子进程立即击杀并报告。
 * 用法：gwq-guard --qemu <PID> --report <file> [--interval <ms>] [--allow <name>...]
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#ifdef _WIN32
#include <windows.h>
#include <tlhelp32.h>
#else
#include <unistd.h>
#include <signal.h>
#include <dirent.h>
#include <ctype.h>
#endif

static long nowMs(void) {
#ifdef _WIN32
  return (long)GetTickCount64();
#else
  struct timespec ts; clock_gettime(CLOCK_MONOTONIC, &ts);
  return ts.tv_sec * 1000L + ts.tv_nsec / 1000000L;
#endif
}

static void writeReport(const char *path, const char *type, const char *child) {
  if (!path) return;
  FILE *f = fopen(path, "a");
  if (!f) return;
  fprintf(f, "{\"type\":\"%s\",\"child\":\"%s\",\"ts\":%ld}\n", type, child ? child : "", nowMs());
  fclose(f);
}

static int allowedName(const char *name, char **allow, int nallow) {
  for (int i = 0; i < nallow; i++) if (allow[i] && strstr(name, allow[i])) return 1;
  return 0;
}

#ifdef _WIN32
static int childrenOf(DWORD pid, char *out, int cap, char **allow, int nallow) {
  HANDLE snap = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
  if (snap == INVALID_HANDLE_VALUE) return 0;
  PROCESSENTRY32 pe; pe.dwSize = sizeof(pe);
  int hit = 0;
  if (Process32First(snap, &pe)) {
    do {
      if (pe.th32ParentProcessID == pid) {
        if (!allowedName(pe.szExeFile, allow, nallow)) {
          snprintf(out, cap, "%s", pe.szExeFile);
          hit = 1; break;
        }
      }
    } while (Process32Next(snap, &pe));
  }
  CloseHandle(snap);
  return hit;
}
static void killTree(DWORD pid) {
  HANDLE h = OpenProcess(PROCESS_TERMINATE, FALSE, pid);
  if (h) { TerminateProcess(h, 1); CloseHandle(h); }
}
#else
static int childrenOf(int pid, char *out, int cap, char **allow, int nallow) {
  DIR *d = opendir("/proc");
  if (!d) return 0;
  struct dirent *e; int hit = 0;
  while ((e = readdir(d))) {
    if (!isdigit((unsigned char)e->d_name[0])) continue;
    char stat[320]; snprintf(stat, sizeof(stat), "/proc/%s/stat", e->d_name);
    FILE *f = fopen(stat, "r");
    if (!f) continue;
    int pid2 = 0, ppid = 0; char comm[256] = {0};
    if (fscanf(f, "%d %255s %*c %d", &pid2, comm, &ppid) == 3 && ppid == pid) {
      size_t l = strlen(comm);
      if (l >= 2 && comm[0] == '(' && comm[l-1] == ')') { comm[l-1] = 0; memmove(comm, comm + 1, l - 1); }
      if (!allowedName(comm, allow, nallow)) { snprintf(out, cap, "%s", comm); hit = 1; fclose(f); break; }
    }
    fclose(f);
  }
  closedir(d);
  return hit;
}
static void killTree(int pid) { kill(pid, SIGKILL); }
#endif

static int alive(int pid) {
#ifdef _WIN32
  HANDLE h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, (DWORD)pid);
  if (!h) return 0; CloseHandle(h); return 1;
#else
  return kill(pid, 0) == 0;
#endif
}

int main(int argc, char **argv) {
  int qemu = 0; const char *report = NULL; int interval = 2000;
  char *allow[32]; int nallow = 0;
  for (int i = 1; i < argc; i++) {
    if (!strcmp(argv[i], "--qemu") && i + 1 < argc) qemu = atoi(argv[++i]);
    else if (!strcmp(argv[i], "--report") && i + 1 < argc) report = argv[++i];
    else if (!strcmp(argv[i], "--interval") && i + 1 < argc) interval = atoi(argv[++i]);
    else if (!strcmp(argv[i], "--allow") && i + 1 < argc && nallow < 32) allow[nallow++] = argv[++i];
  }
  if (qemu <= 0 || !report) { fprintf(stderr, "usage: gwq-guard --qemu <PID> --report <file> [--interval <ms>]\n"); return 2; }
  writeReport(report, "started", "");
  if (interval < 200) interval = 200;
  while (1) {
#ifdef _WIN32
    Sleep(interval);
#else
    usleep(interval * 1000);
#endif
    if (!alive(qemu)) { writeReport(report, "qemu-exit", ""); return 0; }
    char child[512] = {0};
    if (childrenOf(qemu, child, sizeof(child), allow, nallow)) {
      writeReport(report, "escape", child);
      killTree((int)qemu);
      return 3;
    }
  }
}
