#!/usr/bin/perl
# Perl twin of `node game/build.js publish`, for machines without Node.
# Writes paw_haven_prototype.html (single file, art + modules merged), byte-identical to the Node build
# (minus its `node --check` syntax check and banned-word check).
#   perl tools/build.pl
use strict; use warnings;
use FindBin; chdir "$FindBin::Bin/.." or die $!;
sub rd { my $f = shift; open my $h, '<:raw', $f or die "$f: $!"; local $/; my $s = <$h>; $s }
sub cat_dir { my $d = shift; join '', map { rd("game/$d/$_") } grep { length } map { s/^\s+|\s+$//gr } split /\n/, rd("game/$d/ORDER.txt") }
sub mod { my $s = rd(shift); die "</script in module\n" if $s =~ m{</script}i; $s }
my $out = rd('game/shell.html');
# v2.15: worlds F and G join when their files exist (same as game/build.js)
my $art  = join "\n", map { mod($_) } (qw(dogs/pawart_dogs.js world/pawart_world_a.js world/pawart_world_b.js world/pawart_world_c.js world/pawart_world_d.js world/pawart_world_e.js), grep { -e $_ } qw(world/pawart_world_f.js world/pawart_world_g.js world/pawart_shop.js world/pawart_world_n.js world/pawart_world_q.js world/pawart_world_w.js)); # v2.24: the kind shop's art (world SHOP) last, inline; v2.34: world N (Nice City) after it, when it exists; v2.35: world Q (Quiet time) after N, when it exists; v2.36: world W (Draw your own) after Q, when it exists
my $mods = join "\n", map { mod($_) } qw(mods/genes.js mods/pawaudio.js mods/walkrun.js mods/toys.js mods/garden.js mods/kitchen.js mods/qr.js);
my $i18n = join "\n", map { rd($_) } grep { -e $_ } qw(game/i18n/msg.js game/i18n/packed.js); # v2.14, same as game/build.js
for ([ '/*@@I18N@@*/', $i18n ], [ '/*@@CSS@@*/', cat_dir('css') ], [ '/*@@GAME@@*/', cat_dir('src') ], [ '/*@@PAWART@@*/', $art ], [ '/*@@PAWMODS@@*/', $mods ]) {
  my $i = index($out, $_->[0]); die "missing slot $_->[0]\n" if $i < 0; substr($out, $i, length $_->[0]) = $_->[1];
}
open my $w, '>:raw', 'paw_haven_prototype.html' or die $!; print $w $out; close $w;
printf "publish build ok %.2f MB -> paw_haven_prototype.html\n", length($out) / 1e6;
