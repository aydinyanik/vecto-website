// Decode a .vecto with Vecto's own codec; print the first error, or re-encode it
// in the current format when an output path is given.
#include "vecto/core/document.hpp"
#include "vecto/core/document_codec.hpp"

#include <fstream>
#include <iostream>
#include <sstream>

int main(int argc, char** argv) {
  if (argc < 2) { std::cerr << "usage: vecto_check in.vecto [out.vecto]\n"; return 2; }
  std::ifstream in(argv[1], std::ios::binary);
  std::stringstream buffer;
  buffer << in.rdbuf();
  vecto::core::Document document;
  const auto result = vecto::core::DocumentCodec::decode(buffer.str(), document);
  if (!result.ok) { std::cout << "INVALID: " << result.message << "\n"; return 1; }
  if (argc > 2) {
    const auto written = vecto::core::DocumentCodec::write_atomic(argv[2], document);
    if (!written.ok) { std::cout << "WRITE FAILED: " << written.message << "\n"; return 1; }
  }
  std::cout << "OK\n";
  return 0;
}
