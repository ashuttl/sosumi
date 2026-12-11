# Unpacks one face's files from a piece of one of Panic's archives of Audion faces: bin/audion-fetch runs
# it. The piece is the part of the zip that holds the face's files, each a local header and its data, one
# after another; `unzip` will not read a part of a zip, and this needs only perl as it comes.
#
#     perl audion-unpack.pl PIECE OUT NAME     writes OUT/NAME/<the face's files>; prints how many
#
use strict; use warnings; use Compress::Raw::Zlib; use File::Path qw(make_path); use File::Basename;
my ($in, $out, $want) = @ARGV;
open(my $f, '<:raw', $in) or die "cannot read $in"; my $d = do { local $/; <$f> }; close $f;
my ($p, $n) = (0, 0);
while (substr($d, $p, 4) eq "PK\x03\x04") {
  my ($ver, $flag, $method, $t, $dt, $crc, $cs, $us, $nl, $xl) = unpack('vvvvvVVVvv', substr($d, $p + 4, 26));
  my $name = substr($d, $p + 30, $nl); $p += 30 + $nl + $xl; my $body = '';
  if ($method == 8) {
    my $rest = substr($d, $p); my $had = length($rest);
    my ($i, $st) = Compress::Raw::Zlib::Inflate->new(-WindowBits => -MAX_WBITS);
    $st = $i->inflate($rest, $body); die "bad data in $name" unless $st == Z_STREAM_END;
    $p += $had - length($rest);
  } else { $body = substr($d, $p, $cs); $p += $cs; }
  if ($flag & 8) { $p += substr($d, $p, 4) eq "PK\x07\x08" ? 16 : 12; }
  my @parts = split m{/}, $name;
  next if $name =~ m{/$} or @parts < 2 or $parts[-2] ne $want or $parts[-1] =~ /^\./ or grep { $_ eq '..' || $_ eq '__MACOSX' } @parts;
  make_path("$out/$want"); open(my $o, '>:raw', "$out/$want/$parts[-1]") or die "cannot write"; print $o $body; close $o; $n++;
}
print "$n\n"; exit($n ? 0 : 3);
