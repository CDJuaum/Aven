# Aven Browser (Windows first). CEF is not vendored: point AVEN_CEF_ROOT at an extracted CEF binary distribution
# (see ../scripts/fetch-cef.ps1).
cmake_minimum_required(VERSION 3.21)
set(CMAKE_CONFIGURATION_TYPES Debug Release CACHE STRING "Supported configurations" FORCE)
project(aven_browser C CXX)
set_property(GLOBAL PROPERTY USE_FOLDERS ON)

if(NOT AVEN_CEF_ROOT)
  message(FATAL_ERROR "Set -DAVEN_CEF_ROOT=<extracted CEF binary distribution>")
endif()
set(CEF_ROOT "${AVEN_CEF_ROOT}")
set(CMAKE_MODULE_PATH ${CMAKE_MODULE_PATH} "${CEF_ROOT}/cmake")
find_package(CEF REQUIRED)
add_subdirectory(${CEF_LIBCEF_DLL_WRAPPER_PATH} libcef_dll_wrapper)

# Engine-independent core: no CEF includes. Tested on its own.
add_library(aven_core STATIC src/core/url.cc src/core/history_page.cc src/core/browser_core.cc)
target_include_directories(aven_core PUBLIC src)
target_compile_features(aven_core PUBLIC cxx_std_20)
SET_COMMON_TARGET_PROPERTIES(aven_core)  # same CRT and flags as the CEF targets

# SQLite amalgamation (public domain, unmodified) plus the Storage implementation.
add_library(aven_storage STATIC src/storage/sqlite_storage.cc third_party/sqlite/sqlite3.c)
target_include_directories(aven_storage PUBLIC src third_party/sqlite)
target_compile_features(aven_storage PUBLIC cxx_std_20)
target_compile_definitions(aven_storage PRIVATE SQLITE_THREADSAFE=1 SQLITE_OMIT_LOAD_EXTENSION SQLITE_DQS=0)
SET_COMMON_TARGET_PROPERTIES(aven_storage)

enable_testing()
foreach(t url_test core_test storage_test)
  add_executable(${t} tests/${t}.cc)
  SET_EXECUTABLE_TARGET_PROPERTIES(${t})
  target_link_libraries(${t} aven_core aven_storage)
  add_test(NAME ${t} COMMAND ${t})
endforeach()

if(NOT OS_WINDOWS)
  message(FATAL_ERROR "Only Windows is implemented so far.")
endif()
if(NOT USE_SANDBOX)
  message(FATAL_ERROR "Aven requires the CEF sandbox; build with the sandbox enabled.")
endif()

set(AVEN_TARGET aven)
SET_CEF_TARGET_OUT_DIR()
ADD_LOGICAL_TARGET("libcef_lib" "${CEF_LIB_DEBUG}" "${CEF_LIB_RELEASE}")

add_library(${AVEN_TARGET} SHARED
  src/main_win.cc src/aven_app.cc src/platform/host_window.cc src/engine/cef_engine.cc)
SET_LIBRARY_TARGET_PROPERTIES(${AVEN_TARGET})
target_include_directories(${AVEN_TARGET} PRIVATE src)
add_dependencies(${AVEN_TARGET} libcef_dll_wrapper)
target_link_libraries(${AVEN_TARGET} aven_core aven_storage libcef_lib libcef_dll_wrapper ${CEF_STANDARD_LIBS})

COPY_SINGLE_FILE(${AVEN_TARGET} ${CEF_BINARY_DIR}/bootstrap.exe ${CEF_TARGET_OUT_DIR}/${AVEN_TARGET}.exe)
COPY_FILES("${AVEN_TARGET}" "${CEF_BINARY_FILES}" "${CEF_BINARY_DIR}" "${CEF_TARGET_OUT_DIR}")
COPY_FILES("${AVEN_TARGET}" "${CEF_RESOURCE_FILES}" "${CEF_RESOURCE_DIR}" "${CEF_TARGET_OUT_DIR}")
SET_LPAC_ACLS("${AVEN_TARGET}")

# Built chrome UI (cd ui && npm run build) is copied next to the executable when present.
if(EXISTS "${CMAKE_CURRENT_SOURCE_DIR}/ui/dist")
  add_custom_command(TARGET ${AVEN_TARGET} POST_BUILD
    COMMAND ${CMAKE_COMMAND} -E copy_directory "${CMAKE_CURRENT_SOURCE_DIR}/ui/dist" "${CEF_TARGET_OUT_DIR}/ui")
endif()
