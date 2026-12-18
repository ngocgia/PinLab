// Native reference: only call the pure scene function, never the MMIO entry point.
#include <stdio.h>
#include "main.c"
int main(int argc,char **argv){
  for(int y=0;y<240;y++)for(int x=0;x<240;x++){
    unsigned v=scene(x,y,argc>1);
    putchar(v>>8);putchar(v&255);
  }
  return 0;
}
